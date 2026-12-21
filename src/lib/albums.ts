import "server-only";
import { createClient } from "@/lib/supabase/server";

export const PHOTO_BUCKET = "photos";
export const THUMB_URL_SECONDS = 600; // 10 minutes
export const FULL_URL_SECONDS = 300; // 5 minutes
export const PHOTOS_PER_PAGE = 60;

export type AlbumSummary = {
  id: string;
  ownerName?: string | null;
  title: string;
  description: string | null;
  event_date: string | null;
  photoCount: number;
  coverUrl: string | null;
};

export type PhotoTile = { id: string; thumbUrl: string; width: number; height: number; caption: string | null };

/** Sign many storage paths in one request. RLS decides which ones the user may see. */
async function signPaths(paths: string[], seconds: number): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (paths.length === 0) return result;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, seconds);
  for (const item of data ?? []) {
    if (item.signedUrl && item.path) result.set(item.path, item.signedUrl);
  }
  return result;
}

/** Albums owned by the signed-in user, newest first, with a cover thumbnail. */
export async function listMyAlbums(limit = 100): Promise<AlbumSummary[]> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];

  const { data } = await supabase
    .from("albums")
    .select("id, title, description, event_date, cover:photos!albums_cover_photo_fk(thumb_path), photos!photos_album_id_fkey(count)")
    .eq("owner_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  const rows = (data ?? []) as unknown as Array<{
    id: string;
    title: string;
    description: string | null;
    event_date: string | null;
    cover: { thumb_path: string } | null;
    photos: { count: number }[];
  }>;
  const urls = await signPaths(rows.flatMap((r) => (r.cover ? [r.cover.thumb_path] : [])), THUMB_URL_SECONDS);

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    event_date: r.event_date,
    photoCount: r.photos[0]?.count ?? 0,
    coverUrl: r.cover ? (urls.get(r.cover.thumb_path) ?? null) : null,
  }));
}

export type AlbumDetail = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  visibility: "private" | "friends";
};

export async function getAlbum(id: string): Promise<AlbumDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("albums").select("id, owner_id, title, description, event_date, visibility").eq("id", id).maybeSingle();
  return data;
}

/** One page of ready photos in an album, with short-lived thumbnail URLs. */
export async function listAlbumPhotos(albumId: string, page: number): Promise<{ photos: PhotoTile[]; total: number }> {
  const supabase = await createClient();
  const from = page * PHOTOS_PER_PAGE;
  const { data, count } = await supabase
    .from("photos")
    .select("id, thumb_path, width, height, caption", { count: "exact" })
    .eq("album_id", albumId)
    .eq("status", "ready")
    .order("created_at", { ascending: false })
    .range(from, from + PHOTOS_PER_PAGE - 1);

  const rows = data ?? [];
  const urls = await signPaths(rows.map((r) => r.thumb_path), THUMB_URL_SECONDS);
  return {
    total: count ?? 0,
    photos: rows.flatMap((r) => {
      const thumbUrl = urls.get(r.thumb_path);
      return thumbUrl ? [{ id: r.id, thumbUrl, width: r.width, height: r.height, caption: r.caption }] : [];
    }),
  };
}

/** Albums friends have shared with me (RLS returns only the ones I may see). */
export async function listFriendsAlbums(limit = 8): Promise<AlbumSummary[]> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data } = await supabase
    .from("albums")
    .select("id, title, description, event_date, owner:profiles!albums_owner_id_fkey(full_name), cover:photos!albums_cover_photo_fk(thumb_path), photos!photos_album_id_fkey(count)")
    .neq("owner_id", auth.user.id)
    .order("updated_at", { ascending: false })
    .limit(limit);
  const rows = (data ?? []) as unknown as Array<{
    id: string;
    title: string;
    description: string | null;
    event_date: string | null;
    owner: { full_name: string | null } | null;
    cover: { thumb_path: string } | null;
    photos: { count: number }[];
  }>;
  const urls = await signPaths(rows.flatMap((r) => (r.cover ? [r.cover.thumb_path] : [])), THUMB_URL_SECONDS);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    event_date: r.event_date,
    ownerName: r.owner?.full_name ?? null,
    photoCount: r.photos[0]?.count ?? 0,
    coverUrl: r.cover ? (urls.get(r.cover.thumb_path) ?? null) : null,
  }));
}

export function formatEventDate(date: string | null): string | null {
  if (!date) return null;
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
