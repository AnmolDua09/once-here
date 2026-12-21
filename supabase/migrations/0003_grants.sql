-- once here · migration 0003 · explicit table privileges
--
-- Some Supabase projects don't give the `authenticated` role access to new tables
-- automatically. Without these grants, signed-in users get "permission denied" and the
-- app sends them back to the login page. RLS policies still decide WHICH rows they get.
-- Safe to run more than once.

grant usage on schema public to authenticated;

-- profiles: read (RLS: own row only); update only the listed columns (granted in 0001)
grant select on public.profiles to authenticated;
grant update (full_name, college, course, branch, specialization, grad_year, onboarded_at)
  on public.profiles to authenticated;

-- consent_records: read own, append only
grant select, insert on public.consent_records to authenticated;

-- Nothing at all for signed-out visitors.
revoke all on public.profiles, public.consent_records from anon;

-- Backfill: create profiles for anyone who signed up before 0001 was run.
insert into public.profiles (id, email, full_name, avatar_url)
select u.id,
       u.email,
       nullif(left(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''), 80), ''),
       u.raw_user_meta_data ->> 'avatar_url'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);
