-- once here · migration 0001 · profiles and consent records (Phase 2)
-- Run once in Supabase: Dashboard → SQL Editor → paste this file → Run.

-- ---------------------------------------------------------------------------
-- Profiles: one row per signed-up user, created automatically on sign-up.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  email           text not null,
  full_name       text,
  avatar_url      text,                       -- Google photo for now; own upload in Phase 3
  college         text,
  course          text,
  branch          text,                       -- only for engineering
  specialization  text,                       -- non-engineering courses, or branch = 'other'
  grad_year       smallint,
  onboarded_at    timestamptz,
  is_banned       boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint full_name_length   check (full_name is null or char_length(full_name) between 2 and 80),
  constraint college_length     check (college is null or char_length(college) between 2 and 120),
  constraint course_valid       check (course is null or course in
    ('engineering','computer_applications','science','commerce','management','arts','other')),
  constraint branch_valid       check (branch is null or branch in
    ('cse','aids','aiml','mechanical','electrical','other')),
  -- Branch only makes sense for engineering; engineering requires one.
  constraint branch_needs_engineering check (
    (course = 'engineering' and branch is not null) or (course is distinct from 'engineering' and branch is null)
  ),
  constraint specialization_length check (specialization is null or char_length(specialization) between 2 and 80),
  constraint grad_year_range    check (grad_year is null or grad_year between 2000 and 2040),
  -- A completed profile must have the required fields.
  constraint onboarding_complete check (
    onboarded_at is null
    or (full_name is not null and college is not null and course is not null and grad_year is not null
        and (branch is distinct from 'other' or specialization is not null))
  )
);

-- Create a profile automatically whenever someone signs up with Google.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80), ''),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at current.
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: you can read and edit only your own profile for now.
-- (Friends seeing each other's profiles arrives with connections in Phase 4.)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "read own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Users may only change these columns. Email, is_banned, created_at etc. are off-limits,
-- even through the API with their own valid token.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, college, course, branch, specialization, grad_year, onboarded_at)
  on public.profiles to authenticated;
-- No insert/delete policies: rows are created by the trigger and deleted with the account.

-- ---------------------------------------------------------------------------
-- Consent records: append-only log of what each user agreed to, and when.
-- ---------------------------------------------------------------------------
create table public.consent_records (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  consent_type    text not null check (consent_type in ('terms', 'face_enrollment', 'face_scan_my_uploads')),
  granted         boolean not null,
  policy_version  text not null,
  created_at      timestamptz not null default now()
);

create index consent_records_user_idx on public.consent_records (user_id, created_at desc);

alter table public.consent_records enable row level security;

create policy "read own consents" on public.consent_records
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "record own consent" on public.consent_records
  for insert to authenticated
  with check (user_id = (select auth.uid()));
-- No update or delete policies: the log can't be rewritten.
