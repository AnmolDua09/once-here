-- once here · migration 0005 · album creation fix, photo reports, account deletion
-- Run after 0001–0004.

-- ---------------------------------------------------------------------------
-- Fix: creating an album failed with "violates row-level security policy".
-- INSERT ... RETURNING checks the SELECT policy on the new row, but can_view_album()
-- looks the row up in the table, where it isn't visible yet. Checking owner_id directly
-- on the row avoids the lookup for your own albums and photos (and is faster).
-- ---------------------------------------------------------------------------
drop policy "read visible albums" on public.albums;
create policy "read visible albums" on public.albums
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.can_view_album(id));

drop policy "viewers read photos" on public.photos;
create policy "viewers read photos" on public.photos
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.can_view_photo(id));

-- ---------------------------------------------------------------------------
-- Reports. Reviewed by the admin in Table Editor → reports. The uploader can't see them.
-- ---------------------------------------------------------------------------
create table public.reports (
  id           bigint generated always as identity primary key,
  photo_id     uuid not null references public.photos (id) on delete cascade,
  reporter_id  uuid not null references public.profiles (id) on delete cascade,
  reason       text not null check (reason in ('remove_me', 'inappropriate', 'not_theirs', 'other')),
  details      text check (details is null or char_length(details) <= 500),
  status       text not null default 'open' check (status in ('open', 'resolved')),
  created_at   timestamptz not null default now(),
  unique (photo_id, reporter_id)
);

alter table public.reports enable row level security;
create policy "see own reports" on public.reports
  for select to authenticated using (reporter_id = (select auth.uid()));
revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;

create function public.report_photo(p_photo_id uuid, p_reason text, p_details text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_view_photo(p_photo_id) then raise exception 'photo not found'; end if;
  insert into public.reports (photo_id, reporter_id, reason, details)
  values (p_photo_id, auth.uid(), p_reason, nullif(trim(p_details), ''))
  on conflict (photo_id, reporter_id)
  do update set reason = excluded.reason, details = excluded.details, status = 'open';
end;
$$;

-- ---------------------------------------------------------------------------
-- Delete my account. Removes the sign-in and, by cascade, every row about this person.
-- The app deletes their photo files from storage first; this refuses to run otherwise,
-- so files can't be left behind with no owner.
-- ---------------------------------------------------------------------------
create function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (
    select 1 from storage.objects
    where bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text
  ) then
    raise exception 'photo files must be deleted first';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.report_photo(uuid, text, text), public.delete_my_account() from public, anon;
grant execute on function public.report_photo(uuid, text, text), public.delete_my_account() to authenticated;
