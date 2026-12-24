"use server";

import { redirect } from "next/navigation";
import { PHOTO_BUCKET } from "@/lib/albums";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type DeleteState = { error?: string };

/** Deletes every photo file, then the account itself. The database refuses the second step if files remain. */
export async function deleteAccount(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  const profile = await requireProfile();
  if (String(formData.get("confirm") ?? "").trim().toLowerCase() !== "delete") {
    return { error: 'Type "delete" to confirm.' };
  }

  const supabase = await createClient();
  const { data: photos, error: listError } = await supabase.from("photos").select("full_path, thumb_path").eq("owner_id", profile.id);
  if (listError) return { error: "Couldn't delete your account. Nothing was removed." };

  const paths = photos.flatMap((p) => [p.full_path, p.thumb_path]);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(PHOTO_BUCKET).remove(paths.slice(i, i + 100));
    if (error) return { error: "Some photo files couldn't be deleted. Your account still exists; please try again." };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "Your photos were deleted but the account wasn't. Please try again." };

  await supabase.auth.signOut({ scope: "local" }); // clear this browser's cookies
  redirect("/");
}
