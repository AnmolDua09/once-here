"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { onboardingSchema, type OnboardingFieldErrors } from "@/lib/onboarding-schema";
import { createClient } from "@/lib/supabase/server";

const TERMS_VERSION = "2026-12-v1";

export type OnboardingState = { errors?: OnboardingFieldErrors };

export async function completeOnboarding(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const profile = await requireProfile(); // re-check the session on the server; never trust the form
  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    const errors: OnboardingFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form") as keyof OnboardingFieldErrors;
      errors[key] ??= issue.message;
    }
    return { errors };
  }

  const supabase = await createClient();
  const firstTime = !profile.onboarded_at;

  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, onboarded_at: profile.onboarded_at ?? new Date().toISOString() })
    .eq("id", profile.id);
  if (error) return { errors: { form: "Couldn't save your profile. Please try again." } };

  if (firstTime) {
    await supabase
      .from("consent_records")
      .insert({ user_id: profile.id, consent_type: "terms", granted: true, policy_version: TERMS_VERSION });
  }

  redirect("/home");
}
