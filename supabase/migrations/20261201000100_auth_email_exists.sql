-- auth_email_exists function + revoke from anon, authenticated

create or replace function public.auth_email_exists(p_email text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (select 1 from auth.users where email = lower(p_email));
$$;

revoke execute on function public.auth_email_exists(text) from public, anon, authenticated;
grant execute on function public.auth_email_exists(text) to service_role;
