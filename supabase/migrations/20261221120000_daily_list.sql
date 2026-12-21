-- Saathi's day: today's list (the day's small steps from the approved plan), ticked off by the client in the app,
-- with a one-tap check-in or by telling Saathi; the evening "steps left" note; and the short report at the end of the day.
-- The steps themselves are worked out from the approved plan by the app (lib/saathi/checklist.ts).
-- The database stores only which steps were ticked off, by key: sleep, meds, walk, meal:lunch, habit:0 ...

-- 1. Ticks: one row per step per day (India date). The client and the care team can read them.
--    Only the server writes them, through saathi_record (bot key), after checking the step is on today's list.
create table public.day_ticks (
  signup_id uuid not null references public.signups(id) on delete cascade,
  day date not null,
  item text not null check (item ~ '^(sleep|meds|walk|meal:(breakfast|lunch|dinner)|habit:[0-9])$'),
  status text not null check (status in ('done', 'partly', 'missed')),
  source text not null default 'app' check (source in ('app', 'quick', 'chat')),
  updated_at timestamptz not null default now(),
  primary key (signup_id, day, item)
);
alter table public.day_ticks enable row level security;
revoke all on public.day_ticks from public, anon, authenticated;
grant select on public.day_ticks to authenticated;
create policy client_read_own_day_ticks on public.day_ticks for select to authenticated using (signup_id = private.my_signup_id());
create policy staff_read_day_ticks on public.day_ticks for select to authenticated using (private.is_staff());

-- 2. Saving a turn: as before, plus ticks for today's list.
--    p.ticks = [{item, status, source}], p.untick = [item, ...] (the client unticked it in the app).
--    A step that is done is never turned back into "partly" (say, a short walk logged after a full one).
create or replace function public.saathi_record(p_key text, p_signup_id uuid, p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare m jsonb; t jsonb; v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.signups where id = p_signup_id) then return false; end if;
  for m in select * from jsonb_array_elements(coalesce(p -> 'messages', '[]')) loop
    insert into public.messages(signup_id, direction, body, kind, wa_message_id)
    values (p_signup_id, m ->> 'direction', left(m ->> 'body', 4096), left(m ->> 'kind', 60), nullif(left(m ->> 'wa_message_id', 200), ''))
    on conflict (wa_message_id) do nothing;
  end loop;
  if p ? 'checkin' then
    insert into public.checkins(signup_id, type, raw_message, had_photo, on_plan, notes, barrier, barrier_detail)
    values (p_signup_id, p -> 'checkin' ->> 'type', left(p -> 'checkin' ->> 'raw_message', 4096),
            coalesce((p -> 'checkin' ->> 'had_photo')::boolean, false), coalesce(p -> 'checkin' ->> 'on_plan', 'n/a'), left(p -> 'checkin' ->> 'notes', 1000),
            case when p -> 'checkin' ->> 'barrier' in ('time','work','family_meals','eating_out','travel','social','taste','hunger','cost','health','mood','knowledge','other')
                 then p -> 'checkin' ->> 'barrier' end,
            left(nullif(btrim(coalesce(p -> 'checkin' ->> 'barrier_detail', '')), ''), 500));
  end if;
  if p ? 'alert' then
    insert into public.alerts(signup_id, severity, reason, message_excerpt)
    values (p_signup_id, p -> 'alert' ->> 'severity', left(p -> 'alert' ->> 'reason', 500), left(p -> 'alert' ->> 'message_excerpt', 500));
  end if;
  for t in select * from jsonb_array_elements(case when jsonb_typeof(p -> 'ticks') = 'array' then p -> 'ticks' else '[]'::jsonb end) loop
    if jsonb_typeof(t) = 'object'
       and (t ->> 'item') ~ '^(sleep|meds|walk|meal:(breakfast|lunch|dinner)|habit:[0-9])$'
       and (t ->> 'status') in ('done', 'partly', 'missed') then
      insert into public.day_ticks (signup_id, day, item, status, source, updated_at)
      values (p_signup_id, v_today, t ->> 'item', t ->> 'status',
              case when (t ->> 'source') in ('app', 'quick', 'chat') then t ->> 'source' else 'app' end, now())
      on conflict (signup_id, day, item) do update set status = excluded.status, source = excluded.source, updated_at = now()
        where not (public.day_ticks.status = 'done' and excluded.status = 'partly');
    end if;
  end loop;
  delete from public.day_ticks
  where signup_id = p_signup_id and day = v_today
    and item in (select jsonb_array_elements_text(case when jsonb_typeof(p -> 'untick') = 'array' then p -> 'untick' else '[]'::jsonb end));
  update public.signups set
    last_client_message_at = case when (p ->> 'client_spoke')::boolean then now() else last_client_message_at end,
    urgent_open = case when (p ->> 'urgent')::boolean then true else urgent_open end,
    status = coalesce(p ->> 'status', status),
    deletion_requested_at = case when (p ->> 'delete')::boolean then now() else deletion_requested_at end,
    updated_at = now()
  where id = p_signup_id;
  return true;
end $$;

-- 3. Saathi's context: as before, plus today's ticks. The first message of the day (with today's list) now
--    comes on the day a plan is approved too: only an earlier "daily" message today stops it.
create or replace function public.saathi_context(p_key text, p_phone text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s record; v_plan record; v_msgs jsonb; v_start timestamptz; v_profile jsonb; v_checkins jsonb; v_review jsonb;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  select * into s from public.signups where phone = '+' || regexp_replace(p_phone, '\D', '', 'g');
  if not found then return null; end if;
  select id, version, plan, approved_at, changes into v_plan from public.plans
    where signup_id = s.id and status = 'approved' order by version desc limit 1;
  select min(approved_at) into v_start from public.plans where signup_id = s.id and status = 'approved';
  select profile - 'name' into v_profile from public.intakes where signup_id = s.id;
  select coalesce(jsonb_agg(jsonb_build_object('direction', direction, 'body', body) order by created_at), '[]') into v_msgs
    from (select direction, body, created_at from public.messages where signup_id = s.id order by created_at desc limit 12) m;
  select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'type', type, 'on_plan', on_plan, 'notes', notes,
                                               'barrier', barrier, 'barrier_detail', barrier_detail) order by created_at), '[]') into v_checkins
    from (select * from public.checkins where signup_id = s.id and created_at > now() - interval '7 days' order by created_at desc limit 40) c;
  select jsonb_build_object('status', status, 'trigger', trigger, 'created_at', created_at) into v_review
    from public.reviews where signup_id = s.id and created_at > now() - interval '30 days' order by created_at desc limit 1;
  return jsonb_build_object(
    'signup_id', s.id, 'name', s.name, 'language', s.language, 'status', s.status, 'urgent_open', s.urgent_open,
    'plan', v_plan.plan, 'recent', v_msgs, 'last_client_message_at', s.last_client_message_at,
    'programme_months', coalesce(s.programme_months, case when (v_profile ->> 'programme_months') in ('3','6','12') then (v_profile ->> 'programme_months')::int end),
    'programme_day', case when v_start is null then null else (v_today - (v_start at time zone 'Asia/Kolkata')::date) + 1 end,
    'plan_version', v_plan.version, 'plan_approved_at', v_plan.approved_at, 'plan_changes', v_plan.changes,
    'profile', v_profile, 'checkins', v_checkins, 'review', v_review,
    'ticks_today', coalesce((select jsonb_agg(jsonb_build_object('item', item, 'status', status) order by item)
                             from public.day_ticks where signup_id = s.id and day = v_today), '[]'::jsonb),
    'opener_today', exists (select 1 from public.messages where signup_id = s.id and direction = 'out'
                            and kind = 'daily' and (created_at at time zone 'Asia/Kolkata')::date = v_today));
end $$;

-- 4. Phone notes: a "steps left" note in the evening, and "your report is ready" at the end of the day.
alter table private.push_sent drop constraint push_sent_slot_check;
alter table private.push_sent add constraint push_sent_slot_check check (slot in ('morning', 'evening', 'report'));
alter table private.push_sent drop constraint push_sent_kind_check;
alter table private.push_sent add constraint push_sent_kind_check check (kind in ('morning', 'evening', 'nudge', 'steps_left', 'report'));

-- 5. Who is due a reminder: as before, plus (in the evening) the plan, the programme day and today's ticks,
--    so the server can count the steps left (lib/saathi/reminders.ts).
create or replace function private.push_due(p_slot text, p_today date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_slot is null or p_slot not in ('morning', 'evening') then raise exception 'bad slot'; end if;
  return coalesce((select jsonb_agg(row_to_json(x)) from (
    select s.id as signup_id, s.name, s.language,
      p_today - greatest(
        (st.start at time zone 'Asia/Kolkata')::date,
        (s.last_client_message_at at time zone 'Asia/Kolkata')::date,
        (select (max(c.created_at) at time zone 'Asia/Kolkata')::date from public.checkins c where c.signup_id = s.id),
        (select (max(m.created_at) at time zone 'Asia/Kolkata')::date from public.messages m where m.signup_id = s.id and m.kind = 'daily')
      ) as quiet_days,
      case when p_slot = 'evening' then lp.plan end as plan,
      lp.approved_at as plan_approved_at,
      (p_today - (st.start at time zone 'Asia/Kolkata')::date) + 1 as programme_day,
      coalesce((select jsonb_agg(jsonb_build_object('item', t.item, 'status', t.status)) from public.day_ticks t
                where t.signup_id = s.id and t.day = p_today), '[]'::jsonb) as ticks,
      subs.list as subs
    from public.signups s
    join lateral (select min(p.approved_at) as start from public.plans p where p.signup_id = s.id and p.status = 'approved') st on st.start is not null
    join lateral (select p.plan, p.approved_at from public.plans p where p.signup_id = s.id and p.status = 'approved'
                  order by p.version desc limit 1) lp on true
    join lateral (
      select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth)) as list
      from public.profiles pr join private.push_subscriptions ps on ps.user_id = pr.id
      where pr.signup_id = s.id) subs on subs.list is not null
    where s.status in ('plan_approved', 'active') and s.deletion_requested_at is null and not s.urgent_open
      and not exists (select 1 from private.push_sent r where r.signup_id = s.id and r.day = p_today and r.slot = p_slot)
  ) x), '[]'::jsonb);
end $$;
revoke all on function private.push_due(text, date) from public, anon, authenticated;

-- 6. Claim a slot before sending: as before, now with the report slot and the new kinds (each in its own slot).
create or replace function public.push_claim(p_key text, p_slot text, p_items jsonb) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date; v_ids uuid[];
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  if p_slot is null or p_slot not in ('morning', 'evening', 'report') then raise exception 'bad slot'; end if;
  with ins as (
    insert into private.push_sent (signup_id, day, slot, kind)
    select s.id, v_today, p_slot, i ->> 'kind'
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) i
    join public.signups s on s.id::text = i ->> 'signup_id'
    where (p_slot, i ->> 'kind') in (('morning', 'morning'), ('morning', 'nudge'), ('evening', 'evening'), ('evening', 'steps_left'), ('report', 'report'))
    on conflict do nothing
    returning signup_id)
  select coalesce(array_agg(signup_id), '{}') into v_ids from ins;
  return v_ids;
end $$;

-- 7. Who gets a report tonight: clients with an approved plan who ticked off at least one step today (done or
--    partly) and have no report yet today. Nobody gets a report of an empty day: Saathi never nags.
--    Same exclusions as reminders: STOP, deletion requests, an open urgent alert. subs = their phones, if any.
--    (private.report_due takes "today" as an input so tests can play any day.)
create or replace function private.report_due(p_today date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return coalesce((select jsonb_agg(row_to_json(x)) from (
    select s.id as signup_id, s.name, s.language,
      lp.plan, lp.approved_at as plan_approved_at,
      (p_today - (st.start at time zone 'Asia/Kolkata')::date) + 1 as programme_day,
      (select jsonb_agg(jsonb_build_object('item', t.item, 'status', t.status)) from public.day_ticks t
        where t.signup_id = s.id and t.day = p_today) as ticks,
      coalesce((select jsonb_agg(left(c.notes, 200) order by c.created_at) from public.checkins c
                where c.signup_id = s.id and c.notes is not null and (c.created_at at time zone 'Asia/Kolkata')::date = p_today), '[]'::jsonb) as notes,
      (select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth))
        from public.profiles pr join private.push_subscriptions ps on ps.user_id = pr.id where pr.signup_id = s.id) as subs
    from public.signups s
    join lateral (select min(p.approved_at) as start from public.plans p where p.signup_id = s.id and p.status = 'approved') st on st.start is not null
    join lateral (select p.plan, p.approved_at from public.plans p where p.signup_id = s.id and p.status = 'approved'
                  order by p.version desc limit 1) lp on true
    where s.status in ('plan_approved', 'active') and s.deletion_requested_at is null and not s.urgent_open
      and exists (select 1 from public.day_ticks t where t.signup_id = s.id and t.day = p_today and t.status in ('done', 'partly'))
      and not exists (select 1 from public.messages m where m.signup_id = s.id and m.direction = 'out' and m.kind = 'report'
                      and (m.created_at at time zone 'Asia/Kolkata')::date = p_today)
  ) x), '[]'::jsonb);
end $$;
revoke all on function private.report_due(date) from public, anon, authenticated;

create or replace function public.report_due(p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  return private.report_due((now() at time zone 'Asia/Kolkata')::date);
end $$;
-- The server calls it with the public key plus the bot key, like the reminder functions.
revoke all on function public.report_due(text) from public, authenticated;
grant execute on function public.report_due(text) to anon;
