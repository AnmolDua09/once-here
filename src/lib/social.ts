import "server-only";
import { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET, THUMB_URL_SECONDS, type PhotoTile } from "@/lib/albums";

export type Person = { id: string; full_name: string | null; avatar_url: string | null; college: string | null };

const PERSON = "id, full_name, avatar_url, college";

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

type ConnectionRow = {
  id: string;
  status: "pending" | "accepted";
  requester_id: string;
  requester: Person | null;
  addressee: Person | null;
};

/** Friends, requests sent to me, and requests I've sent. */
export async function listConnections() {
  const { supabase, userId } = await me();
  const { data } = await supabase
    .from("connections")
    .select(`id, status, requester_id, requester:profiles!connections_requester_id_fkey(${PERSON}), addressee:profiles!connections_addressee_id_fkey(${PERSON})`)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as ConnectionRow[];

  const other = (r: ConnectionRow) => (r.requester_id === userId ? r.addressee : r.requester);
  const withPerson = (r: ConnectionRow) => ({ connectionId: r.id, person: other(r) }) as { connectionId: string; person: Person | null };
  return {
    friends: rows.filter((r) => r.status === "accepted").map(withPerson),
    incoming: rows.filter((r) => r.status === "pending" && r.requester_id !== userId).map(withPerson),
    outgoing: rows.filter((r) => r.status === "pending" && r.requester_id === userId).map(withPerson),
  };
}

export async function listFriends(): Promise<Person[]> {
  const { friends } = await listConnections();
  return friends.flatMap((f) => (f.person ? [f.person] : []));
}

export async function unreadCount(): Promise<number> {
  const { supabase, userId } = await me();
  if (!userId) return 0;
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

export type NotificationItem = {
  id: number;
  type: "connection_request" | "connection_accepted" | "tagged";
  read: boolean;
  createdAt: string;
  actor: Person | null;
  photoId: string | null;
  thumbUrl: string | null;
};

export async function listNotifications(): Promise<NotificationItem[]> {
  const { supabase, userId } = await me();
  if (!userId) return [];
  const { data } = await supabase
    .from("notifications")
    .select(`id, type, read_at, created_at, photo_id, actor:profiles!notifications_actor_id_fkey(${PERSON}), photo:photos(thumb_path)`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  const rows = (data ?? []) as unknown as Array<{
    id: number;
    type: NotificationItem["type"];
    read_at: string | null;
    created_at: string;
    photo_id: string | null;
    actor: Person | null;
    photo: { thumb_path: string } | null;
  }>;

  const paths = rows.flatMap((r) => (r.photo ? [r.photo.thumb_path] : []));
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, THUMB_URL_SECONDS);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    read: Boolean(r.read_at),
    createdAt: r.created_at,
    actor: r.actor,
    photoId: r.photo_id,
    thumbUrl: r.photo ? (urls.get(r.photo.thumb_path) ?? null) : null,
  }));
}

/** Photos other people uploaded in which I'm tagged. */
export async function listMemoriesOfMe(): Promise<PhotoTile[]> {
  const { supabase, userId } = await me();
  if (!userId) return [];
  const { data } = await supabase
    .from("photo_tags")
    .select("created_at, photo:photos!inner(id, owner_id, thumb_path, width, height, caption, status, owner:profiles!photos_owner_id_fkey(full_name))")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(300);
  const rows = ((data ?? []) as unknown as Array<{
    photo: { id: string; owner_id: string; thumb_path: string; width: number; height: number; caption: string | null; status: string; owner: { full_name: string | null } | null };
  }>).filter((r) => r.photo.status === "ready" && r.photo.owner_id !== userId);

  const paths = rows.map((r) => r.photo.thumb_path);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, THUMB_URL_SECONDS);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }
  return rows.flatMap((r) => {
    const thumbUrl = urls.get(r.photo.thumb_path);
    if (!thumbUrl) return [];
    const by = r.photo.owner?.full_name?.split(" ")[0];
    return [{ id: r.photo.id, thumbUrl, width: r.photo.width, height: r.photo.height, caption: r.photo.caption ?? (by ? `from ${by}` : null) }];
  });
}
