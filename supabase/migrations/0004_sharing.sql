-- once here · migration 0004 · friends, tags, sharing, notifications (Phase 4)
-- Run after 0001–0003.
--
-- Sharing rules, in one place:
--   You can see a photo if you uploaded it, OR you're tagged in it,
--   OR its album is shared with friends and you're friends with the uploader.
-- Multi-step changes (tag + notify, accept + notify) happen inside SECURITY DEFINER
-- functions so they're atomic and can't be half-done or forged from the browser.

-- ---------------------------------------------------------------------------
-- Connections (friendships)
-- ---------------------------------------------------------------------------
create table public.connections (
  id            uuid primary key default gen_random_uuid(),
  requester_id  uuid not null references public.profiles (id) on delete cascade,
  addressee_id  uuid not null references public.profiles (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at    timestamptz not null default now(),
  responded_at  timestamptz,
  constraint no_self_connection check (requester_id <> addressee_id)
);

-- One connection per pair of people, whichever direction it was sent in.
create unique index connections_pair_unique
  on public.connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index connections_addressee_idx on public.connections (addressee_id, status);
create index connections_requester_idx on public.connections (requester_id, status);

create function public.are_connected(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.connections c
    where c.status = 'accepted'
      and ((c.requester_id = a and c.addressee_id = b) or (c.requester_id = b and c.addressee_id = a))
  );
$$;

-- ---------------------------------------------------------------------------
-- Tags: "this person is in this photo". Being tagged also shares the photo with them.
-- ---------------------------------------------------------------------------
create table public.photo_tags (
  photo_id    uuid not null references public.photos (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  tagged_by   uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (photo_id, user_id)
);
create index photo_tags_user_idx on public.photo_tags (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        text not null check (type in ('connection_request', 'connection_accepted', 'tagged')),
  actor_id    uuid references public.profiles (id) on delete cascade,
  photo_id    uuid references public.photos (id) on delete cascade,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Visibility rules (replacing the Phase 3 "owner only" version)
-- ---------------------------------------------------------------------------
create or replace function public.can_view_photo(p_photo_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.photos p
    join public.albums a on a.id = p.album_id
    join public.profiles me on me.id = (select auth.uid())
    where p.id = p_photo_id
      and not me.is_banned
      and (
        p.owner_id = me.id
        or exists (select 1 from public.photo_tags t where t.photo_id = p.id and t.user_id = me.id)
        or (a.visibility = 'friends' and public.are_connected(p.owner_id, me.id))
      )
  );
$$;

create function public.can_view_album(p_album_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.albums a
    join public.profiles me on me.id = (select auth.uid())
    where a.id = p_album_id
      and not me.is_banned
      and (a.owner_id = me.id or (a.visibility = 'friends' and public.are_connected(a.owner_id, me.id)))
  );
$$;

-- You can see: yourself, your friends, and people with a pending request to/from you.
create function public.can_see_profile(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_id = (select auth.uid())
    or exists (
      select 1 from public.connections c
      where (c.requester_id = (select auth.uid()) and c.addressee_id = p_id)
         or (c.addressee_id = (select auth.uid()) and c.requester_id = p_id)
    );
$$;

drop policy "read own profile" on public.profiles;
create policy "read visible profiles" on public.profiles
  for select to authenticated using (public.can_see_profile(id));

drop policy "owner reads albums" on public.albums;
create policy "read visible albums" on public.albums
  for select to authenticated using (public.can_view_album(id));

-- ---------------------------------------------------------------------------
-- RLS for the new tables. Writes go through the functions below.
-- ---------------------------------------------------------------------------
alter table public.connections enable row level security;
alter table public.photo_tags enable row level security;
alter table public.notifications enable row level security;

create policy "see own connections" on public.connections
  for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

create policy "see tags on viewable photos" on public.photo_tags
  for select to authenticated using (public.can_view_photo(photo_id));

create policy "see own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "mark own notifications read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.connections, public.photo_tags, public.notifications from anon;
grant select on public.connections, public.photo_tags, public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- Actions (called from the app with supabase.rpc). Each checks who is calling.
-- ---------------------------------------------------------------------------

-- Send a friend request by exact email. Returns a status word, never someone's details,
-- so strangers can't use it to look people up.
create function public.send_connection_request(p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  them uuid;
  existing public.connections;
begin
  if me is null then raise exception 'not signed in'; end if;
  select id into them from public.profiles
   where lower(email) = lower(trim(p_email)) and onboarded_at is not null and not is_banned;
  if them is null then return 'not_found'; end if;
  if them = me then return 'self'; end if;

  select * into existing from public.connections
   where least(requester_id, addressee_id) = least(me, them)
     and greatest(requester_id, addressee_id) = greatest(me, them);

  if existing.id is not null then
    -- They had already asked us: sending a request back means "accept".
    if existing.status = 'pending' and existing.addressee_id = me then
      perform public.respond_connection(existing.id, true);
      return 'accepted';
    end if;
    return case existing.status when 'accepted' then 'already_friends' else 'already_sent' end;
  end if;

  insert into public.connections (requester_id, addressee_id) values (me, them);
  insert into public.notifications (user_id, type, actor_id) values (them, 'connection_request', me);
  return 'sent';
end;
$$;

create function public.respond_connection(p_connection_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.connections;
begin
  select * into c from public.connections where id = p_connection_id and addressee_id = auth.uid() and status = 'pending';
  if c.id is null then raise exception 'request not found'; end if;

  if p_accept then
    update public.connections set status = 'accepted', responded_at = now() where id = c.id;
    insert into public.notifications (user_id, type, actor_id) values (c.requester_id, 'connection_accepted', c.addressee_id);
  else
    delete from public.connections where id = c.id;
  end if;
  delete from public.notifications where user_id = auth.uid() and type = 'connection_request' and actor_id = c.requester_id;
end;
$$;

-- Unfriend, or cancel a request you sent. Tags stay; friends-only albums stop being visible.
create function public.remove_connection(p_other uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.connections
   where (requester_id = auth.uid() and addressee_id = p_other)
      or (addressee_id = auth.uid() and requester_id = p_other);
end;
$$;

-- Owner tags a friend: shares the photo with them and notifies them.
create function public.tag_photo(p_photo_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  select owner_id into owner from public.photos where id = p_photo_id and status = 'ready';
  if owner is null or owner <> auth.uid() then raise exception 'only the uploader can tag this photo'; end if;
  if p_user_id <> owner and not public.are_connected(owner, p_user_id) then
    raise exception 'you can only tag friends';
  end if;

  insert into public.photo_tags (photo_id, user_id, tagged_by) values (p_photo_id, p_user_id, owner)
  on conflict do nothing;
  if found and p_user_id <> owner then
    insert into public.notifications (user_id, type, actor_id, photo_id) values (p_user_id, 'tagged', owner, p_photo_id);
  end if;
end;
$$;

-- Remove a tag. Allowed for the uploader, or for the tagged person ("remove me").
create function public.untag_photo(p_photo_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (
    p_user_id = auth.uid()
    or exists (select 1 from public.photos where id = p_photo_id and owner_id = auth.uid())
  ) then
    raise exception 'not allowed';
  end if;
  delete from public.photo_tags where photo_id = p_photo_id and user_id = p_user_id;
  delete from public.notifications where user_id = p_user_id and type = 'tagged' and photo_id = p_photo_id;
end;
$$;

revoke execute on function public.send_connection_request(text), public.respond_connection(uuid, boolean),
  public.remove_connection(uuid), public.tag_photo(uuid, uuid), public.untag_photo(uuid, uuid)
  from public, anon;
grant execute on function public.send_connection_request(text), public.respond_connection(uuid, boolean),
  public.remove_connection(uuid), public.tag_photo(uuid, uuid), public.untag_photo(uuid, uuid)
  to authenticated;
