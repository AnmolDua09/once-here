"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOnboardedProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type RequestState = { message?: string; ok?: boolean };

const messages: Record<string, { text: string; ok: boolean }> = {
  sent: { text: "Request sent! They'll see it in their inbox.", ok: true },
  accepted: { text: "They'd already asked you. You're friends now!", ok: true },
  already_friends: { text: "You're already friends.", ok: true },
  already_sent: { text: "You've already sent them a request.", ok: true },
  self: { text: "That's your own email 🙂", ok: false },
  // This does reveal whether an email has an account. Accepted trade-off: friends need to spot typos.
  not_found: { text: "No one with that email has finished signing up yet. Ask them to join first.", ok: false },
};

export async function sendFriendRequest(_prev: RequestState, formData: FormData): Promise<RequestState> {
  await requireOnboardedProfile();
  const email = z.string().trim().email().max(254).safeParse(formData.get("email"));
  if (!email.success) return { message: "Enter a valid email address.", ok: false };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("send_connection_request", { p_email: email.data });
  if (error) return { message: "Couldn't send the request. Try again.", ok: false };
  revalidatePath("/friends");
  const m = messages[data as string] ?? messages.not_found;
  return { message: m.text, ok: m.ok };
}

export async function respondToRequest(connectionId: string, accept: boolean) {
  await requireOnboardedProfile();
  if (!z.string().uuid().safeParse(connectionId).success) return;
  const supabase = await createClient();
  await supabase.rpc("respond_connection", { p_connection_id: connectionId, p_accept: accept });
  revalidatePath("/friends");
  revalidatePath("/inbox");
}

export async function removeFriend(personId: string) {
  await requireOnboardedProfile();
  if (!z.string().uuid().safeParse(personId).success) return;
  const supabase = await createClient();
  await supabase.rpc("remove_connection", { p_other: personId });
  revalidatePath("/friends");
}
