import Link from "next/link";
import type { ReactNode } from "react";
import { ArcDivider, Logo } from "@/components/paper";

export const LEGAL_UPDATED = "24 December 2026";

/** Who to contact about privacy or removal requests. Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel. */
export function ContactLine() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return email ? (
    <a href={`mailto:${email}`} className="text-ink underline underline-offset-4">
      {email}
    </a>
  ) : (
    <span>the person who runs once here</span>
  );
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/" className="block w-32" aria-label="once here home">
        <Logo />
      </Link>
      <article className="mt-8 bg-white px-6 py-8 shadow-paper sm:px-10">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-graphite/60">Last updated {LEGAL_UPDATED}</p>
        <ArcDivider className="my-6 max-w-40" />
        <div className="space-y-4 leading-relaxed text-graphite/90 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
        </div>
      </article>
      <p className="mt-6 flex gap-4 text-sm text-graphite/60">
        <Link href="/privacy" className="hover:text-ink">Privacy</Link>
        <Link href="/terms" className="hover:text-ink">Terms</Link>
        <Link href="/" className="hover:text-ink">Home</Link>
      </p>
    </main>
  );
}
