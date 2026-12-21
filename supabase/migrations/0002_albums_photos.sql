-- once here · migration 0002 · albums, photos and private photo storage (Phase 3)
-- Run after 0001: Dashboard → SQL Editor → paste → Run.

-- ---------------------------------------------------------------------------
-- Albums
-- ---------------------------------------------------------------------------
create table public.albums (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references public.profiles (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 80),
  description     text check (description is null or char_length(description) <= 500),
  event_date      date,
  -- 'friends' becomes meaningful once connections exist (Phase 4).
  visibility      text not null default 'private' check (visibility in ('private', 'friends')),
  cover_photo_id  uuid,          -- FK added below, after photos exists
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index albums_owner_idx on public.albums (owner_id, created_at desc);

create trigger albums_touch_updated_at
  before update on public.albums
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Photos. Files live in the private "photos" bucket at
--   <owner_id>/<album_id>/<photo_id>/full.jpg   (long edge ≤ 2560 px, no EXIF)
--   <owner_id>/<album_id>/<photo_id>/thumb.webp (≈ 480 px)
-- ---------------------------------------------------------------------------
create table public.photos (
  id            uuid primary key default gen_random_uuid(),
  album_id      uuid not null references public.albums (id) on delete cascade,
  owner_id      uuid not null references public.profiles (id) on delete cascade,
  full_path     text not null,
  thumb_path    text not null,
  width         int  not null check (width between 1 and 4096),
  height        int  not null check (height between 1 and 4096),
  bytes         int  check (bytes is null or bytes > 0),
  content_hash  text not null check (content_hash ~ '^[0-9a-f]{64}$'),  -- SHA-256 of the original file
  caption       text check (caption is null or char_length(caption) <= 140),
  status        text not null default 'uploading' check (status in ('uploading', 'ready')),
  created_at    timestamptz not null default now(),

  -- Duplicate detection: the same original file can't be uploaded twice by one person.
  constraint photos_owner_hash_unique unique (owner_id, content_hash)
);

create index photos_album_idx on public.photos (album_id, created_at desc);
create index photos_owner_idx on public.photos (owner_id, created_at desc);

alter table public.albums
  add constraint albums_cover_photo_fk foreign key (cover_photo_id)
  references public.photos (id) on delete set null;

-- A photo must belong to an album owned by the same person.
create function public.photo_album_owner_matches()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.albums a where a.id = new.album_id and a.owner_id = new.owner_id) then
    raise exception 'album does not belong to photo owner';
  end if;
  return new;
end;
$$;

create trigger photos_album_owner_check
  before insert or update of album_id, owner_id on public.photos
  for each row execute function public.photo_album_owner_matches();

-- Upload quota per person (decision D10). Change the number here to change the quota.
create function public.photo_quota()
returns int language sql immutable as $$ select 150 $$;

create function public.enforce_photo_quota()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select count(*) from public.photos where owner_id = new.owner_id) >= public.photo_quota() then
    raise exception 'photo quota reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger photos_quota
  before insert on public.photos
  for each row execute function public.enforce_photo_quota();

-- ---------------------------------------------------------------------------
-- Who can view a photo. Phase 3: only its owner. Phase 4 extends this function
-- (friends' albums, shared photos) and every policy below picks that up automatically.
-- ---------------------------------------------------------------------------
create function public.can_view_photo(p_photo_id uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.photos p
    join public.profiles me on me.id = (select auth.uid())
    where p.id = p_photo_id
      and not me.is_banned
      and p.owner_id = me.id
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.albums enable row level security;
alter table public.photos enable row level security;

create policy "owner reads albums" on public.albums
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "owner creates albums" on public.albums
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "owner updates albums" on public.albums
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owner deletes albums" on public.albums
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "viewers read photos" on public.photos
  for select to authenticated using (public.can_view_photo(id));
create policy "owner creates photos" on public.photos
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "owner updates photos" on public.photos
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owner deletes photos" on public.photos
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Table privileges (some projects don't grant these automatically; see 0003).
-- RLS above still decides which rows each person can touch.
revoke all on public.albums, public.photos from anon;
grant select, insert, delete on public.albums to authenticated;
grant update (title, description, event_date, visibility, cover_photo_id) on public.albums to authenticated;
grant select, insert, delete on public.photos to authenticated;
-- Owners may only edit these photo columns after insert.
revoke update on public.photos from authenticated;
grant update (caption, status, bytes) on public.photos to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: a private bucket. Only JPEG/WebP up to 5 MB, enforced by Supabase.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Path layout: <owner_id>/<album_id>/<photo_id>/<file>. Folder 1 is the owner, folder 3 the photo.
create policy "upload into own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "overwrite own uploads" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "delete own uploads" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Reading (and signing URLs for) a file follows the same rule as reading its photo row.
create policy "read files of viewable photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.can_view_photo(((storage.foldername(name))[3])::uuid)
    )
  );
