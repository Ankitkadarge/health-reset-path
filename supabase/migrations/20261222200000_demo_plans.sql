-- Demo mode for first plans (founder's decision, 22 Dec 2026, for the demo days).
-- While private.settings 'demo_plans' is true, a client's FIRST plan goes to them as soon as the AI has drafted it,
-- labelled as a demo plan: made by AI, not reviewed by a clinician. It is never recorded as a clinician's
-- approval: approved_by, approver_name and approver_reg_no stay empty and plans.demo is true.
-- Only clients who agreed to the demo consent wording get one (signups.consent_text_version ends in '+demo');
-- anyone who signed up under "a clinician approves every plan" keeps that promise. Adjusted plans from reviews
-- still need a clinician. The server releases a plan with planner_release_demo (bot key only).
-- Switch off:  update private.settings set value = 'false', updated_at = now() where key = 'demo_plans';
-- Plans already sent as demo plans stay labelled; a clinician can review the client and approve a new version.

-- 1. The switch.
create table if not exists private.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
revoke all on private.settings from public, anon, authenticated;
insert into private.settings (key, value) values ('demo_plans', 'true')
  on conflict (key) do update set value = excluded.value, updated_at = now();

create or replace function private.demo_plans_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select value = 'true'::jsonb from private.settings where key = 'demo_plans'), false)
$$;
revoke all on function private.demo_plans_on() from public, anon, authenticated;

-- For the join form and the client app: whether to show the demo wording. No personal data.
create or replace function public.demo_plans_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.demo_plans_on()
$$;
revoke all on function public.demo_plans_on() from public;
grant execute on function public.demo_plans_on() to anon, authenticated;

-- 2. The marker.
alter table public.plans add column if not exists demo boolean not null default false;

-- 3. The approval guard: unchanged for clinicians; a demo plan only through planner_release_demo,
--    and never with anyone's name on it.
create or replace function public.guard_plan_approval() returns trigger
language plpgsql security definer set search_path = '' as $$
declare me public.staff;
begin
  if tg_op = 'UPDATE' and old.status <> 'draft' then
    raise exception 'Only draft plans can be changed. Make a new version instead.';
  end if;
  if new.demo then
    if tg_op <> 'UPDATE' or new.status <> 'approved' or coalesce(current_setting('hrp.demo_release', true), '') <> 'on'
       or not private.demo_plans_on() then
      raise exception 'Only the demo release can mark a plan as a demo plan.';
    end if;
    new.approved_by := null; new.approver_name := null; new.approver_reg_no := null; new.approved_at := now();
    return new;
  end if;
  if new.status in ('approved','rejected') then
    me := private.current_staff();
    if me.id is null or me.role <> 'clinician' or me.registration_no is null then
      raise exception 'Only a clinician with a registration number can approve or reject a plan.';
    end if;
    new.approved_by := me.id; new.approver_name := me.name; new.approver_reg_no := me.registration_no; new.approved_at := now();
  else
    new.approved_by := null; new.approver_name := null; new.approver_reg_no := null; new.approved_at := null;
  end if;
  return new;
end $$;

-- 4. The release, for the server after the first draft is saved. Returns true when the plan went to the client.
create or replace function public.planner_release_demo(p_key text, p_plan_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  if not private.demo_plans_on() then return false; end if;
  select p.id, p.status, p.version, p.review_id, s.consent_text_version, s.status as signup_status, s.deletion_requested_at
    into v from public.plans p join public.signups s on s.id = p.signup_id where p.id = p_plan_id for update of p;
  if not found or v.status <> 'draft' or v.version <> 1 or v.review_id is not null then return false; end if;
  if coalesce(v.consent_text_version, '') not like '%+demo' then return false; end if;
  if v.deletion_requested_at is not null or v.signup_status in ('opted_out', 'declined') then return false; end if;
  perform set_config('hrp.demo_release', 'on', true);
  update public.plans set status = 'approved', demo = true where id = p_plan_id;
  perform set_config('hrp.demo_release', '', true);
  return true;
end $$;
revoke all on function public.planner_release_demo(text, uuid) from public, authenticated;
grant execute on function public.planner_release_demo(text, uuid) to anon;

-- 5. The first message in the chat says it is a demo plan, in the client's language.
create or replace function private.after_plan_decision() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_label text := '';
begin
  if old.status = 'draft' and new.status in ('approved', 'rejected') then
    if new.review_id is not null then
      update public.reviews set status = new.status where id = new.review_id;
    end if;
    if new.status = 'approved' then
      update public.signups set status = 'plan_approved', updated_at = now()
        where id = new.signup_id and status in ('new', 'welcomed', 'in_intake', 'plan_drafted');
      if new.demo then
        select case language
                 when 'hi' then 'डेमो प्लान: इसे AI ने बनाया है और अभी किसी डॉक्टर या डायटीशियन ने नहीं जाँचा है। अपने डॉक्टर की सलाह मानें और दवाइयाँ वैसे ही लें जैसे डॉक्टर ने लिखी हैं।'
                 when 'kn' then 'ಡೆಮೊ ಯೋಜನೆ: ಇದನ್ನು AI ತಯಾರಿಸಿದೆ ಮತ್ತು ಇನ್ನೂ ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸಿಲ್ಲ. ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯನ್ನು ಪಾಲಿಸಿ ಮತ್ತು ವೈದ್ಯರು ಬರೆದಂತೆಯೇ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಿ.'
                 else 'Demo plan: made by AI and not yet reviewed by a doctor or dietitian. Follow your own doctor''s advice and take your medicines exactly as prescribed.'
               end || E'\n\n' into v_label
          from public.signups where id = new.signup_id;
      end if;
      insert into public.messages (signup_id, direction, body, kind)
      values (new.signup_id, 'out',
              left(coalesce(v_label, '') || coalesce(nullif(new.changes -> 'for_client' ->> 'text', ''), new.plan -> 'client_summary' ->> 'text', 'Your plan is ready.'), 4096),
              case when new.version > 1 then 'plan_update' else 'welcome' end);
    end if;
  end if;
  return null;
end $$;

-- 6. Saathi learns whether the plan is a demo plan, so it never says a clinician approved it.
create or replace function public.saathi_context(p_key text, p_phone text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s record; v_plan record; v_msgs jsonb; v_start timestamptz; v_profile jsonb; v_checkins jsonb; v_review jsonb;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not private.bot_ok(p_key) then raise exception 'not allowed'; end if;
  select * into s from public.signups where phone = '+' || regexp_replace(p_phone, '\D', '', 'g');
  if not found then return null; end if;
  select id, version, plan, approved_at, changes, demo into v_plan from public.plans
    where signup_id = s.id and status = 'approved' order by version desc limit 1;
  select min(approved_at) into v_start from public.plans where signup_id = s.id and status = 'approved';
  select profile - 'name' into v_profile from public.intakes where signup_id = s.id;
  select coalesce(jsonb_agg(jsonb_build_object('direction', direction, 'body', body) order by created_at, id), '[]') into v_msgs
    from (select id, direction, body, created_at from public.messages where signup_id = s.id order by created_at desc, id desc limit 12) m;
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
    'plan_demo', coalesce(v_plan.demo, false),
    'profile', v_profile, 'checkins', v_checkins, 'review', v_review,
    'ticks_today', coalesce((select jsonb_agg(jsonb_build_object('item', item, 'status', status) order by item)
                             from public.day_ticks where signup_id = s.id and day = v_today), '[]'::jsonb),
    'opener_today', exists (select 1 from public.messages where signup_id = s.id and direction = 'out'
                            and kind = 'daily' and (created_at at time zone 'Asia/Kolkata')::date = v_today));
end $$;
