-- Disable MFA requirement for staff writes: role permission is sufficient with email and password.
create or replace function private.can_write(requested text)
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select private.has_permission(requested)
$$;
