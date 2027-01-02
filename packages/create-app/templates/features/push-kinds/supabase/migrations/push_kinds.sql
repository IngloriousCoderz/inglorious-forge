-- The kinds of push each person turned off: a list of what is off, so that a
-- kind added later starts on. "all" turns every push off, and the other choices
-- are kept for when they come back.
alter table public.profiles
  add column muted_push text[] not null default '{}'
    check (cardinality(muted_push) <= 100);

-- One of the app's NOTIFICATION_KINDS. Without one, only "all" turns it off.
alter table public.notifications
  add column kind text;

create function public.is_push_muted(p_user_id uuid, p_kind text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user_id and muted_push && array['all', p_kind]
  );
$$;

revoke execute on function public.is_push_muted(uuid, text)
from public, anon, authenticated;
grant execute on function public.is_push_muted(uuid, text) to service_role;

-- As before, but for what the person turned off.
drop trigger wake_push_notify on public.notifications;
create trigger wake_push_notify
  after insert on public.notifications
  for each row
  when (not public.is_push_muted(new.user_id, new.kind))
  execute function public.wake_push_notify();
