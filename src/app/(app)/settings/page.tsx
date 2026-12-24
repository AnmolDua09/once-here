import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { requireOnboardedProfile } from "@/lib/auth";
import { DeleteAccount } from "./DeleteAccount";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const profile = await requireOnboardedProfile();
  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>

      <section className="mt-8 bg-white p-6 shadow-paper">
        <h2 className="text-lg font-semibold">Profile</h2>
        <p className="mb-4 mt-1 text-sm text-graphite/70">
          {profile.full_name} · {profile.email}
        </p>
        <ButtonLink href="/onboarding" variant="secondary" size="sm">Edit profile</ButtonLink>
      </section>

      <section className="mt-6 bg-white p-6 shadow-paper">
        <h2 className="text-lg font-semibold">Privacy</h2>
        <p className="mt-1 text-sm text-graphite/70">
          Choose who sees each album under its &quot;Edit details&quot;. Read the{" "}
          <Link href="/privacy" className="text-ink underline underline-offset-4">Privacy Policy</Link> or{" "}
          <Link href="/terms" className="text-ink underline underline-offset-4">Terms</Link>.
        </p>
      </section>

      <section className="mt-6 bg-white p-6 shadow-paper">
        <h2 className="text-lg font-semibold">Delete account</h2>
        <p className="mt-1 text-sm text-graphite/70">
          Permanently deletes your profile, albums, friends and every photo you uploaded, including
          photos your friends can see now. This can&apos;t be undone, so download anything you want to keep first.
        </p>
        <DeleteAccount />
      </section>
    </main>
  );
}
