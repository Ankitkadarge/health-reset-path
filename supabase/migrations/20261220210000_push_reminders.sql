-- Phone reminders from Saathi (web push).
-- A client turns reminders on in the app; their browser gives us a push address for that phone.
-- Twice a day the server asks who is due (see public.push_reminders_due) and sends a short note.
-- Both tables live in "private": nobody reads or writes them directly, only through the functions below.

-- 1. One row per phone or browser that turned reminders on. Removed when the person turns them off,
--    logs out, or the push service says the address no longer works. Deleting the account deletes them.
create table private.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  saved_at timestamptz not null default now()
);
create index push_subscriptions_user on private.push_subscriptions (user_id);
alter table private.push_subscriptions enable row level security;

-- 2. Which reminder went to whom, so a client never gets the same slot twice in a day.
create table private.push_sent (
  signup_id uuid not null references public.signups(id) on delete cascade,
  day date not null,
  slot text not null check (slot in ('morning', 'evening')),
  kind text not null check (kind in ('morning', 'evening', 'nudge')),
  sent_at timestamptz not null default now(),
  primary key (signup_id, day, slot)
);
alter table private.push_sent enable row level security;
revoke all on private.push_subscriptions, private.push_sent from public, anon, authenticated;

-- Only the browsers' real push services: the server never posts anywhere else.
create or replace function private.push_endpoint_ok(p_endpoint text) returns boolean
language sql immutable set search_path = '' as $$
  select p_endpoint is not null and char_length(p_endpoint) <= 1000
    and p_endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'
$$;

-- 3. For the signed-in client: save this phone's push address (or move it to them, if someone else
--    used this phone before). Keeps at most 5 phones or browsers per person.
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null or not private.push_endpoint_ok(p_endpoint)
     or p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]{80,100}={0,2}$'
     or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{16,30}={0,2}$' then
    return false;
  end if;
  insert into private.push_subscriptions (endpoint, user_id, p256dh, auth, saved_at)
  values (p_endpoint, v_user, p_p256dh, p_auth, clock_timestamp())
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, saved_at = clock_timestamp();
  delete from private.push_subscriptions
  where user_id = v_user and endpoint not in (
    select endpoint from private.push_subscriptions where user_id = v_user order by saved_at desc limit 5);
  return true;
end $$;

-- 4. For the signed-in client: stop reminders on this phone.
create or replace function public.push_unsubscribe(p_endpoint text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
  return found;
end $$;

-- 5. For the signed-in client: this phone's saved address, with the name and language for the
--    "reminders are on" note. Only their own; the keys came from their own browser.
create or replace function public.push_mine(p_endpoint text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth,
           'language', coalesce(s.language, pr.language, 'en'), 'name', coalesce(s.name, pr.name, ''))
  from private.push_subscriptions ps
  left join public.profiles pr on pr.id = ps.user_id
  left join public.signups s on s.id = pr.signup_id
  where ps.endpoint = p_endpoint and ps.user_id = auth.uid()
$$;

-- 6. For the server (bot key): clients with an approved plan and reminders on, not yet sent this slot today.
--    (private.push_due takes "today" as an input so tests can play the days after approval.)
--    quiet_days = whole days (India time) since they last opened the app ("daily" message), chatted or
--    checked in, or since their first plan was approved. The server decides from that (lib/saathi/reminders.ts).
--    Skipped: STOP, deletion requests, and anyone with an open urgent alert (coaching is paused then).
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
      subs.list as subs
    from public.signups s
    join lateral (select min(p.approved_at) as start from public.plans p where p.signup_id = s.id and p.status = 'approved') st on st.start is not null
    join lateral (
      select jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth)) as list
      from public.profiles pr join private.push_subscriptions ps on ps.user_id = pr.id
      where pr.signup_id = s.id) subs on subs.list is not null
    where s.status in ('plan_approved', 'active') and s.deletion_requested_at is null and not s.urgent_open
      and not exists (select 1 from private.push_sent r where r.signup_id = s.id and r.day = p_today and r.slot = p_slot)
  ) x), '[]'::jsonb);
end $$;
revoke all on function private.push_due(text, date) from public, anon, authenticated;

create or replace function public.push_reminders_due(p_key text, p_slot text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  return private.push_due(p_slot, (now() at time zone 'Asia/Kolkata')::date);
end $$;

-- 7. For the server (bot key): claim today's slot before sending, so a repeated run never sends twice.
--    Returns the sign-ups that were claimed now.
create or replace function public.push_claim(p_key text, p_slot text, p_items jsonb) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date; v_ids uuid[];
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  if p_slot is null or p_slot not in ('morning', 'evening') then raise exception 'bad slot'; end if;
  with ins as (
    insert into private.push_sent (signup_id, day, slot, kind)
    select s.id, v_today, p_slot, i ->> 'kind'
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) i
    join public.signups s on s.id::text = i ->> 'signup_id'
    where i ->> 'kind' in ('morning', 'evening', 'nudge')
    on conflict do nothing
    returning signup_id)
  select coalesce(array_agg(signup_id), '{}') into v_ids from ins;
  return v_ids;
end $$;

-- 8. For the server (bot key): forget push addresses the push service says are gone.
create or replace function public.push_drop(p_key text, p_endpoints text[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  delete from private.push_subscriptions where endpoint = any(coalesce(p_endpoints, '{}'));
  get diagnostics n = row_count;
  return n;
end $$;

-- Who may call what: signed-in clients the first three, the server (public key + bot key) the last three.
revoke all on function private.push_endpoint_ok(text) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['public.push_subscribe(text, text, text)', 'public.push_unsubscribe(text)', 'public.push_mine(text)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  foreach f in array array['public.push_reminders_due(text, text)', 'public.push_claim(text, text, jsonb)', 'public.push_drop(text, text[])'] loop
    execute format('revoke all on function %s from public, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
