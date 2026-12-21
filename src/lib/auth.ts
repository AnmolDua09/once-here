import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  college: string | null;
  course: string | null;
  branch: string | null;
  specialization: string | null;
  grad_year: number | null;
  onboarded_at: string | null;
  is_banned: boolean;
};

/**
 * The signed-in user's profile, or null. getUser() asks Supabase Auth to confirm the
 * session, so this is safe to base authorization decisions on.
 * cache() means several components in one request share a single lookup.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, college, course, branch, specialization, grad_year, onboarded_at, is_banned")
    .eq("id", auth.user.id)
    .maybeSingle();

  // Signed in but the profile can't be read: that's a setup problem, not "signed out".
  // Fail loudly instead of bouncing the user back to the login page.
  if (error) throw new Error(`Couldn't load your profile (${error.code}: ${error.message}). Have all SQL migrations been run?`);
  if (!profile) throw new Error("You're signed in but have no profile row. Run supabase/migrations/0003_grants.sql (it backfills missing profiles).");
  return profile;
});

/** For pages that need a signed-in user who may not have finished onboarding. */
export async function requireProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.is_banned) redirect("/banned");
  return profile;
}

/** For pages inside the app proper: signed in, not banned, onboarding finished. */
export async function requireOnboardedProfile(): Promise<Profile> {
  const profile = await requireProfile();
  if (!profile.onboarded_at) redirect("/onboarding");
  return profile;
}
