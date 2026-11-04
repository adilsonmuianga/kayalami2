-- Restore the checked-in staff-write contract after production drift.
-- Keep role permissions unchanged; staff also need a verified second factor.
create or replace function private.can_write(requested text)
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select (auth.jwt()->>'aal') = 'aal2' and private.has_permission(requested)
$$;
