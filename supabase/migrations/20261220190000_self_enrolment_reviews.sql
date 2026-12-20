-- Self-enrolment in the web app, Saathi's full client context, barriers, and progress reviews
-- that draft a new plan version for the clinician (CLAUDE.md 8.1, 8.4, 8.5).
-- Safety rule 1 still holds: every plan, including revised versions, is inserted as a DRAFT and
-- only a clinician with a registration number can approve it (guard_plan_approval, unchanged).

-- 1. Sign-ups made by the client themself in the web app
alter table public.signups
  add column if not exists user_id uuid unique references auth.users(id) on delete set null,
  add column if not exists programme_months int check (programme_months in (3, 6, 12)),
  add column if not exists source text not null default 'landing' check (source in ('landing', 'app', 'staff'));

-- 2. Why something was hard (root causes Saathi hears)
alter table public.checkins
  add column if not exists barrier text check (barrier in ('time','work','family_meals','eating_out','travel','social','taste','hunger','cost','health','mood','knowledge','other')),
  add column if not exists barrier_detail text check (char_length(barrier_detail) <= 500);

-- 3. Progress reviews: day 7, 15, 30, monthly, low adherence, or asked for by the client or staff
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  signup_id uuid not null references public.signups(id) on delete cascade,
  created_at timestamptz not null default now(),
  trigger text not null check (trigger in ('day7','day15','day30','monthly','low_adherence','client','staff')),
  programme_day int,
  client_note text check (char_length(client_note) <= 1000),
  status text not null default 'drafting' check (status in ('drafting','drafted','no_change','failed','approved','rejected')),
  window_start timestamptz,
  window_end timestamptz,
  adherence jsonb,
  summary text check (char_length(summary) <= 4000),
  working jsonb not null default '[]'::jsonb,
  blockers jsonb not null default '[]'::jsonb,
  recommended_change text check (char_length(recommended_change) <= 4000),
  plan_id uuid references public.plans(id) on delete set null,
  ai_model text,
  error text check (char_length(error) <= 1000),
  finished_at timestamptz
);
create index if not exists reviews_signup_created on public.reviews (signup_id, created_at desc);
alter table public.reviews enable row level security;
drop policy if exists staff_read_reviews on public.reviews;
create policy staff_read_reviews on public.reviews for select to authenticated using (private.is_staff());
drop policy if exists client_read_own_reviews on public.reviews;
create policy client_read_own_reviews on public.reviews for select to authenticated using (signup_id = private.my_signup_id());
revoke all on public.reviews from anon;

-- 4. A plan version can come from a review, with a note on what changed
alter table public.plans
  add column if not exists review_id uuid references public.reviews(id) on delete set null,
  add column if not exists changes jsonb;

-- 5. A client account may be linked to the sign-up it created itself (client_enroll); otherwise staff only.
create or replace function private.guard_profile_link() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.signup_id is distinct from old.signup_id and not private.is_staff()
     and not (new.signup_id is not null and exists (select 1 from public.signups s where s.id = new.signup_id and s.user_id = new.id)) then
    raise exception 'Only staff can link an account to a sign-up.';
  end if;
  return new;
end $$;

-- 6. Enrol: the signed-in client creates their sign-up and full intake in one step.
create or replace function public.client_enroll(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_existing uuid;
  v_status text;
  v_id uuid;
  v_profile jsonb := p -> 'profile';
  v_months int;
  v_con text;
begin
  if v_uid is null then return jsonb_build_object('error', 'signin'); end if;
  if (p ->> 'consent') is distinct from 'true' then return jsonb_build_object('error', 'consent'); end if;
  if jsonb_typeof(v_profile) is distinct from 'object' or octet_length(v_profile::text) > 30000 then return jsonb_build_object('error', 'bad'); end if;
  v_months := case when p ->> 'programme_months' in ('3', '6', '12') then (p ->> 'programme_months')::int end;
  if v_months is null then return jsonb_build_object('error', 'bad'); end if;
  perform pg_advisory_xact_lock(hashtext('enroll:' || v_uid::text));

  select signup_id into v_existing from public.profiles where id = v_uid;
  if v_existing is not null then
    -- Already enrolled: they may correct their answers until a clinician has approved a plan.
    select status into v_status from public.signups where id = v_existing;
    if exists (select 1 from public.plans where signup_id = v_existing and status = 'approved') or v_status in ('opted_out', 'declined') then
      return jsonb_build_object('signup_id', v_existing, 'error', 'already_active');
    end if;
    insert into public.intakes (signup_id, profile, updated_by, updated_at) values (v_existing, v_profile, null, now())
      on conflict (signup_id) do update set profile = excluded.profile, updated_by = null, updated_at = now();
    update public.signups set programme_months = v_months, updated_at = now() where id = v_existing;
    return jsonb_build_object('signup_id', v_existing, 'updated', true);
  end if;

  if (select count(*) from public.signups where created_at > now() - interval '10 minutes') >= 40 then
    return jsonb_build_object('error', 'busy');
  end if;

  begin
    insert into public.signups (name, phone, language, age, conditions, other_condition, consent, consent_at,
                                consent_text_version, user_id, programme_months, source, status)
    values (btrim(p ->> 'name'), p ->> 'phone', p ->> 'language', (p ->> 'age')::int,
            coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'conditions', '[]'::jsonb)) x), '{}'),
            nullif(btrim(coalesce(p ->> 'other_condition', '')), ''), true, now(), left(p ->> 'consent_version', 60),
            v_uid, v_months, 'app', 'in_intake')
    returning id into v_id;
  exception
    when unique_violation then
      get stacked diagnostics v_con = constraint_name;
      return jsonb_build_object('error', case when v_con = 'signups_phone_key' then 'phone_taken' else 'bad' end);
    when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
      return jsonb_build_object('error', 'bad');
  end;

  insert into public.intakes (signup_id, profile, updated_by, updated_at) values (v_id, v_profile, null, now());
  insert into public.profiles (id, email, name, language, signup_id)
  values (v_uid, lower(auth.jwt() ->> 'email'), left(btrim(p ->> 'name'), 100), p ->> 'language', v_id)
  on conflict (id) do update set signup_id = excluded.signup_id, language = excluded.language,
                                 name = coalesce(public.profiles.name, excluded.name);
  return jsonb_build_object('signup_id', v_id, 'updated', false);
end $$;
revoke all on function public.client_enroll(jsonb) from public, anon;
grant execute on function public.client_enroll(jsonb) to authenticated;

-- 7. Saathi's context: plan, profile, programme day, last week's check-ins and barriers, latest review.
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
    'opener_today', exists (select 1 from public.messages where signup_id = s.id and direction = 'out'
                            and kind in ('daily', 'welcome', 'plan_update') and (created_at at time zone 'Asia/Kolkata')::date = v_today));
end $$;

-- 8. Saving a turn: check-ins may now carry a barrier.
create or replace function public.saathi_record(p_key text, p_signup_id uuid, p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare m jsonb;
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
  update public.signups set
    last_client_message_at = case when (p ->> 'client_spoke')::boolean then now() else last_client_message_at end,
    urgent_open = case when (p ->> 'urgent')::boolean then true else urgent_open end,
    status = coalesce(p ->> 'status', status),
    deletion_requested_at = case when (p ->> 'delete')::boolean then now() else deletion_requested_at end,
    updated_at = now()
  where id = p_signup_id;
  return true;
end $$;

-- 9. Everything the planner and the review agent need about one client (server only, bot key).
create or replace function public.planner_context(p_key text, p_signup_id uuid, p_days int default 14) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s record; v_days int := least(greatest(coalesce(p_days, 14), 1), 120);
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  select * into s from public.signups where id = p_signup_id;
  if not found then return null; end if;
  return jsonb_build_object(
    'signup_id', s.id, 'first_name', split_part(btrim(s.name), ' ', 1), 'language', s.language, 'age', s.age,
    'status', s.status, 'urgent_open', s.urgent_open, 'programme_months', s.programme_months,
    'programme_start', (select min(approved_at) from public.plans where signup_id = s.id and status = 'approved'),
    'profile', (select profile from public.intakes where signup_id = s.id),
    'plan', (select jsonb_build_object('id', id, 'version', version, 'plan', plan, 'approved_at', approved_at)
             from public.plans where signup_id = s.id and status = 'approved' order by version desc limit 1),
    'draft_waiting', exists (select 1 from public.plans where signup_id = s.id and status = 'draft'),
    'checkins', coalesce((select jsonb_agg(jsonb_build_object('at', created_at, 'type', type, 'on_plan', on_plan, 'notes', notes,
                                   'barrier', barrier, 'barrier_detail', barrier_detail, 'had_photo', had_photo) order by created_at)
                          from public.checkins where signup_id = s.id and created_at > now() - make_interval(days => v_days)), '[]'::jsonb),
    'client_messages', coalesce((select jsonb_agg(body order by created_at) from (
                          select body, created_at from public.messages where signup_id = s.id and direction = 'in'
                            and created_at > now() - make_interval(days => v_days) order by created_at desc limit 40) m), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('created_at', created_at, 'trigger', trigger, 'status', status,
                                  'summary', summary, 'recommended_change', recommended_change) order by created_at desc)
                         from (select * from public.reviews where signup_id = s.id order by created_at desc limit 3) r), '[]'::jsonb));
end $$;

-- 10. Save an AI draft (first plan or a revision). Always a DRAFT; one draft at a time per client.
create or replace function public.planner_save_draft(p_key text, p_signup_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_version int; v_review uuid;
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  if jsonb_typeof(p -> 'plan') is distinct from 'object' then raise exception 'bad plan'; end if;
  perform pg_advisory_xact_lock(hashtext('plan:' || p_signup_id::text));
  if not exists (select 1 from public.signups where id = p_signup_id) then return null; end if;
  if exists (select 1 from public.plans where signup_id = p_signup_id and status = 'draft') then return null; end if;
  select id into v_review from public.reviews where id = nullif(p ->> 'review_id', '')::uuid and signup_id = p_signup_id;
  select coalesce(max(version), 0) + 1 into v_version from public.plans where signup_id = p_signup_id;
  insert into public.plans (signup_id, version, plan, safety_issues, ai_model, review_id, changes)
  values (p_signup_id, v_version, p -> 'plan', coalesce(p -> 'safety_issues', '[]'::jsonb), left(p ->> 'ai_model', 100), v_review, p -> 'changes')
  returning id into v_id;
  update public.signups set status = 'plan_drafted' where id = p_signup_id and status in ('new', 'welcomed', 'in_intake');
  if v_review is not null then update public.reviews set plan_id = v_id where id = v_review; end if;
  return v_id;
end $$;

-- 11. Start and finish a progress review (server only, bot key). One at a time per client.
create or replace function public.review_start(p_key text, p_signup_id uuid, p_trigger text, p_note text default null, p_programme_day int default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  perform pg_advisory_xact_lock(hashtext('review:' || p_signup_id::text));
  if not exists (select 1 from public.signups where id = p_signup_id) then return null; end if;
  if exists (select 1 from public.reviews where signup_id = p_signup_id and status = 'drafting' and created_at > now() - interval '15 minutes') then return null; end if;
  if exists (select 1 from public.plans where signup_id = p_signup_id and status = 'draft') then return null; end if;
  if p_trigger in ('day7', 'day15', 'day30', 'monthly')
     and exists (select 1 from public.reviews where signup_id = p_signup_id and trigger = p_trigger and programme_day is not distinct from p_programme_day and status <> 'failed') then return null; end if;
  if p_trigger = 'low_adherence'
     and exists (select 1 from public.reviews where signup_id = p_signup_id and created_at > now() - interval '7 days' and status <> 'failed') then return null; end if;
  if p_trigger = 'client'
     and exists (select 1 from public.reviews where signup_id = p_signup_id and trigger = 'client' and created_at > now() - interval '1 day' and status <> 'failed') then return null; end if;
  update public.reviews set status = 'failed', error = coalesce(error, 'Did not finish in time.'), finished_at = now()
    where signup_id = p_signup_id and status = 'drafting';
  insert into public.reviews (signup_id, trigger, client_note, programme_day)
  values (p_signup_id, p_trigger, left(nullif(btrim(coalesce(p_note, '')), ''), 1000), p_programme_day)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.review_finish(p_key text, p_review_id uuid, p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  update public.reviews set
    status = case when p ->> 'status' in ('drafted', 'no_change', 'failed') then p ->> 'status' else 'failed' end,
    window_start = nullif(p ->> 'window_start', '')::timestamptz,
    window_end = nullif(p ->> 'window_end', '')::timestamptz,
    adherence = p -> 'adherence',
    summary = left(p ->> 'summary', 4000),
    working = coalesce(p -> 'working', '[]'::jsonb),
    blockers = coalesce(p -> 'blockers', '[]'::jsonb),
    recommended_change = left(p ->> 'recommended_change', 4000),
    ai_model = left(p ->> 'ai_model', 100),
    error = left(p ->> 'error', 1000),
    finished_at = now()
  where id = p_review_id and status = 'drafting';
  return found;
end $$;

-- 12. Clients with an approved plan, for the daily job (milestone reviews, low adherence, silence).
create or replace function public.saathi_due_list(p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(row_to_json(x)) from (
    select s.id as signup_id, s.language, s.status, s.urgent_open, s.last_client_message_at, s.programme_months,
      ((now() at time zone 'Asia/Kolkata')::date - (st.start at time zone 'Asia/Kolkata')::date) + 1 as programme_day,
      (select count(*) from public.checkins c where c.signup_id = s.id and c.created_at > now() - interval '5 days' and c.on_plan in ('yes', 'partly', 'no')) as rated_5d,
      (select count(*) from public.checkins c where c.signup_id = s.id and c.created_at > now() - interval '5 days' and c.on_plan = 'no') as no_5d,
      (select count(*) from public.checkins c where c.signup_id = s.id and c.created_at > now() - interval '7 days' and c.barrier is not null) as barriers_7d,
      exists (select 1 from public.alerts a where a.signup_id = s.id and a.resolved_at is null and a.reason like 'No check-in%') as silence_alert_open
    from public.signups s
    join lateral (select min(p.approved_at) as start from public.plans p where p.signup_id = s.id and p.status = 'approved') st on st.start is not null
    where s.status in ('plan_approved', 'active') and s.deletion_requested_at is null
  ) x), '[]'::jsonb);
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.planner_context(text, uuid, int)', 'public.planner_save_draft(text, uuid, jsonb)',
    'public.review_start(text, uuid, text, text, int)', 'public.review_finish(text, uuid, jsonb)',
    'public.saathi_due_list(text)', 'public.saathi_context(text, text)', 'public.saathi_record(text, uuid, jsonb)'] loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;

-- 13. When a clinician decides on a plan: keep the review in step, and when approved, Saathi's chat
--     shows the client's summary (first plan) or what changed (later versions).
create or replace function private.after_plan_decision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'draft' and new.status in ('approved', 'rejected') then
    if new.review_id is not null then
      update public.reviews set status = new.status where id = new.review_id;
    end if;
    if new.status = 'approved' then
      insert into public.messages (signup_id, direction, body, kind)
      values (new.signup_id, 'out',
              left(coalesce(nullif(new.changes -> 'for_client' ->> 'text', ''), new.plan -> 'client_summary' ->> 'text', 'Your plan is ready.'), 4096),
              case when new.version > 1 then 'plan_update' else 'welcome' end);
    end if;
  end if;
  return null;
end $$;
revoke all on function private.after_plan_decision() from public, anon, authenticated;
drop trigger if exists plans_after_decision on public.plans;
create trigger plans_after_decision after update on public.plans for each row execute function private.after_plan_decision();
