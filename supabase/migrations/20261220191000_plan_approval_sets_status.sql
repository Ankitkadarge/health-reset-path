-- Approving the first plan moves the client to plan_approved in the database itself,
-- so it no longer depends on the staff page making a second update.
create or replace function private.after_plan_decision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'draft' and new.status in ('approved', 'rejected') then
    if new.review_id is not null then
      update public.reviews set status = new.status where id = new.review_id;
    end if;
    if new.status = 'approved' then
      update public.signups set status = 'plan_approved', updated_at = now()
        where id = new.signup_id and status in ('new', 'welcomed', 'in_intake', 'plan_drafted');
      insert into public.messages (signup_id, direction, body, kind)
      values (new.signup_id, 'out',
              left(coalesce(nullif(new.changes -> 'for_client' ->> 'text', ''), new.plan -> 'client_summary' ->> 'text', 'Your plan is ready.'), 4096),
              case when new.version > 1 then 'plan_update' else 'welcome' end);
    end if;
  end if;
  return null;
end $$;
