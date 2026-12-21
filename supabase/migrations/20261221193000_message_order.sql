-- Saathi's recent chat history (the 12 latest messages) was put in order by time alone. A client's message and
-- Saathi's reply are saved at the same instant, so the AI could see the reply before the message it answers, and the
-- client app showed them the wrong way round. The message id, which grows with each saved message, now breaks the
-- tie, here and in the app. Nothing else in this function changes (same as in 20261221120000_daily_list.sql).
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
    'profile', v_profile, 'checkins', v_checkins, 'review', v_review,
    'ticks_today', coalesce((select jsonb_agg(jsonb_build_object('item', item, 'status', status) order by item)
                             from public.day_ticks where signup_id = s.id and day = v_today), '[]'::jsonb),
    'opener_today', exists (select 1 from public.messages where signup_id = s.id and direction = 'out'
                            and kind = 'daily' and (created_at at time zone 'Asia/Kolkata')::date = v_today));
end $$;
