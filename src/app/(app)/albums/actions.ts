"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOnboardedProfile } from "@/lib/auth";
import { FULL_URL_SECONDS, PHOTO_BUCKET } from "@/lib/albums";
import { albumSchema, MAX_FILES_PER_BATCH, uploadItemSchema, type UploadItem } from "@/lib/album-schema";
import { createClient } from "@/lib/supabase/server";

/*
 * Every action re-checks who is signed in and uses the user's own Supabase client,
 * so Row Level Security has the final say even if someone calls these directly.
 */

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const uuid = z.string().uuid();

export type FormState = { error?: string };

function readAlbumForm(formData: FormData) {
  return albumSchema.safeParse({
    title: formData.get("title") ?? "",
    description: formData.get("description") ?? "",
    eventDate: formData.get("eventDate") ?? "",
    visibility: formData.get("visibility") ?? "private",
  });
}

export async function createAlbum(_prev: FormState, formData: FormData): Promise<FormState> {
  const profile = await requireOnboardedProfile();
  const parsed = readAlbumForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("albums")
    .insert({
      owner_id: profile.id,
      title: parsed.data.title,
      description: parsed.data.description,
      event_date: parsed.data.eventDate,
      visibility: parsed.data.visibility,
    })
    .select("id")
    .single();
  if (error || !data) return { error: "Couldn't create the album. Please try again." };

  redirect(`/albums/${data.id}`);
}

export async function updateAlbum(albumId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(albumId).success) return { error: "Unknown album." };
  const parsed = readAlbumForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("albums")
    .update({ title: parsed.data.title, description: parsed.data.description, event_date: parsed.data.eventDate, visibility: parsed.data.visibility })
    .eq("id", albumId)
    .select("id");
  if (error || !data?.length) return { error: "Couldn't save changes." };

  revalidatePath(`/albums/${albumId}`);
  return {};
}

/** Deletes the files first, then the rows. If file deletion fails, nothing is deleted. */
export async function deleteAlbum(albumId: string): Promise<FormState> {
  const profile = await requireOnboardedProfile();
  if (!uuid.safeParse(albumId).success) return { error: "Unknown album." };
  const supabase = await createClient();

  const { data: album } = await supabase.from("albums").select("id").eq("id", albumId).eq("owner_id", profile.id).maybeSingle();
  if (!album) return { error: "Album not found." };

  const { data: photos } = await supabase.from("photos").select("full_path, thumb_path").eq("album_id", albumId);
  const paths = (photos ?? []).flatMap((p) => [p.full_path, p.thumb_path]);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(PHOTO_BUCKET).remove(paths.slice(i, i + 100));
    if (error) return { error: "Couldn't delete the photo files. Please try again." };
  }

  const { error } = await supabase.from("albums").delete().eq("id", albumId);
  if (error) return { error: "Couldn't delete the album." };

  revalidatePath("/albums");
  redirect("/albums");
}

// ---------------------------------------------------------------------------
// Uploads: the browser processes each photo, asks here for signed upload URLs,
// uploads straight to storage, then calls finalizeUpload so the server can verify.
// ---------------------------------------------------------------------------

export type PreparedUpload =
  | { clientId: string; status: "ok"; photoId: string; full: { path: string; token: string }; thumb: { path: string; token: string } }
  | { clientId: string; status: "duplicate" | "error"; message: string };

export async function prepareUploads(albumId: string, rawItems: UploadItem[]): Promise<PreparedUpload[] | { error: string }> {
  const profile = await requireOnboardedProfile();
  if (!uuid.safeParse(albumId).success) return { error: "Unknown album." };
  const items = z.array(uploadItemSchema).max(MAX_FILES_PER_BATCH).safeParse(rawItems);
  if (!items.success) return { error: "Invalid upload request." };

  const supabase = await createClient();
  const { data: album } = await supabase.from("albums").select("id").eq("id", albumId).eq("owner_id", profile.id).maybeSingle();
  if (!album) return { error: "You can only upload to your own albums." };

  // Look up which of these files this person has uploaded before.
  const { data: existing } = await supabase
    .from("photos")
    .select("id, content_hash, status, album_id, thumb_path")
    .eq("owner_id", profile.id)
    .in("content_hash", items.data.map((i) => i.hash));
  const byHash = new Map((existing ?? []).map((e) => [e.content_hash, e]));

  const results: PreparedUpload[] = [];
  for (const item of items.data) {
    const prior = byHash.get(item.hash);
    if (prior?.status === "ready") {
      results.push({ clientId: item.clientId, status: "duplicate", message: "Already uploaded" });
      continue;
    }

    let photoId: string;
    let thumbPath: string;
    if (prior && prior.album_id === albumId) {
      // A previous attempt didn't finish: reuse its row and upload again.
      photoId = prior.id;
      thumbPath = prior.thumb_path;
    } else if (prior) {
      results.push({ clientId: item.clientId, status: "duplicate", message: "Unfinished upload in another album" });
      continue;
    } else {
      photoId = crypto.randomUUID();
      const folder = `${profile.id}/${albumId}/${photoId}`;
      thumbPath = `${folder}/thumb.${item.thumbType === "image/webp" ? "webp" : "jpg"}`;
      const { error } = await supabase.from("photos").insert({
        id: photoId,
        album_id: albumId,
        owner_id: profile.id,
        full_path: `${folder}/full.jpg`,
        thumb_path: thumbPath,
        width: item.width,
        height: item.height,
        content_hash: item.hash,
      });
      if (error) {
        const quota = error.message.includes("quota");
        results.push({
          clientId: item.clientId,
          status: "error",
          message: quota ? "You've reached your 150-photo limit" : "Couldn't start this upload",
        });
        continue;
      }
    }

    const fullPath = `${profile.id}/${albumId}/${photoId}/full.jpg`;
    const bucket = supabase.storage.from(PHOTO_BUCKET);
    const [full, thumb] = await Promise.all([
      bucket.createSignedUploadUrl(fullPath, { upsert: true }),
      bucket.createSignedUploadUrl(thumbPath, { upsert: true }),
    ]);
    if (full.error || thumb.error) {
      results.push({ clientId: item.clientId, status: "error", message: "Couldn't start this upload" });
      continue;
    }
    results.push({
      clientId: item.clientId,
      status: "ok",
      photoId,
      full: { path: full.data.path, token: full.data.token },
      thumb: { path: thumb.data.path, token: thumb.data.token },
    });
  }
  return results;
}

/** Confirms both files really arrived with the right type and size, then marks the photo ready. */
export async function finalizeUpload(photoId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const profile = await requireOnboardedProfile();
  if (!uuid.safeParse(photoId).success) return { ok: false, message: "Unknown photo." };
  const supabase = await createClient();

  const { data: photo } = await supabase
    .from("photos")
    .select("id, album_id, full_path, thumb_path")
    .eq("id", photoId)
    .eq("owner_id", profile.id)
    .maybeSingle();
  if (!photo) return { ok: false, message: "Unknown photo." };

  const bucket = supabase.storage.from(PHOTO_BUCKET);
  const [full, thumb] = await Promise.all([bucket.info(photo.full_path), bucket.info(photo.thumb_path)]);
  const okFile = (f: typeof full, types: string[]) =>
    !f.error && f.data.size !== undefined && f.data.size > 0 && f.data.size <= MAX_FILE_BYTES && types.includes(f.data.contentType ?? "");
  if (!okFile(full, ["image/jpeg"]) || !okFile(thumb, ["image/jpeg", "image/webp"])) {
    return { ok: false, message: "Upload didn't arrive correctly. Try again." };
  }

  const { error } = await supabase
    .from("photos")
    .update({ status: "ready", bytes: full.data!.size })
    .eq("id", photoId);
  if (error) return { ok: false, message: "Couldn't save this photo." };

  // First photo becomes the album cover.
  await supabase.from("albums").update({ cover_photo_id: photoId }).eq("id", photo.album_id).is("cover_photo_id", null);
  return { ok: true };
}

export async function deletePhoto(photoId: string): Promise<FormState> {
  const profile = await requireOnboardedProfile();
  if (!uuid.safeParse(photoId).success) return { error: "Unknown photo." };
  const supabase = await createClient();

  const { data: photo } = await supabase
    .from("photos")
    .select("id, album_id, full_path, thumb_path")
    .eq("id", photoId)
    .eq("owner_id", profile.id)
    .maybeSingle();
  if (!photo) return { error: "Photo not found." };

  const { error: storageError } = await supabase.storage.from(PHOTO_BUCKET).remove([photo.full_path, photo.thumb_path]);
  if (storageError) return { error: "Couldn't delete the file." };
  await supabase.from("photos").delete().eq("id", photoId);

  revalidatePath(`/albums/${photo.album_id}`);
  return {};
}

/** A short-lived URL for the full-size image, or a download link when download=true. */
export async function getFullPhotoUrl(photoId: string, download = false): Promise<string | null> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(photoId).success) return null;
  const supabase = await createClient();
  // RLS returns the row only if this user may view the photo.
  const { data: photo } = await supabase.from("photos").select("full_path").eq("id", photoId).maybeSingle();
  if (!photo) return null;

  const { data } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrl(photo.full_path, download ? 60 : FULL_URL_SECONDS, download ? { download: `once-here-${photoId.slice(0, 8)}.jpg` } : undefined);
  return data?.signedUrl ?? null;
}

// ---------------------------------------------------------------------------
// Tagging. Tagging a friend shares the photo with them (rules live in the database).
// ---------------------------------------------------------------------------

export async function getPhotoTags(photoId: string): Promise<string[]> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(photoId).success) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("photo_tags").select("user_id").eq("photo_id", photoId);
  return (data ?? []).map((t) => t.user_id);
}

export async function setPhotoTag(photoId: string, userId: string, tagged: boolean): Promise<FormState> {
  await requireOnboardedProfile();
  if (!uuid.safeParse(photoId).success || !uuid.safeParse(userId).success) return { error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.rpc(tagged ? "tag_photo" : "untag_photo", { p_photo_id: photoId, p_user_id: userId });
  if (error) return { error: tagged ? "Couldn't tag. You can only tag friends." : "Couldn't remove the tag." };
  return {};
}

/** "Remove me from this photo": the tagged person takes themselves off. */
export async function removeMeFromPhoto(photoId: string): Promise<FormState> {
  const profile = await requireOnboardedProfile();
  if (!uuid.safeParse(photoId).success) return { error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("untag_photo", { p_photo_id: photoId, p_user_id: profile.id });
  if (error) return { error: "Couldn't remove you from this photo." };
  revalidatePath("/memories");
  return {};
}

/** Short-lived links for several photos at once. RLS drops any this user may not view. */
export async function getDownloadUrls(photoIds: string[]): Promise<{ id: string; url: string }[]> {
  await requireOnboardedProfile();
  const ids = z.array(uuid).min(1).max(30).safeParse(photoIds);
  if (!ids.success) return [];
  const supabase = await createClient();
  const { data: photos } = await supabase.from("photos").select("id, full_path").in("id", ids.data).eq("status", "ready");
  if (!photos?.length) return [];
  const { data: signed } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(photos.map((p) => p.full_path), FULL_URL_SECONDS);
  const byPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return photos.flatMap((p) => {
    const url = byPath.get(p.full_path);
    return url ? [{ id: p.id, url }] : [];
  });
}

export async function reportPhoto(photoId: string, reason: string): Promise<FormState> {
  await requireOnboardedProfile();
  const input = z.object({ id: uuid, reason: z.enum(["remove_me", "inappropriate", "not_theirs", "other"]) }).safeParse({ id: photoId, reason });
  if (!input.success) return { error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("report_photo", { p_photo_id: input.data.id, p_reason: input.data.reason });
  return error ? { error: "Couldn't send the report. Please try again." } : {};
}
