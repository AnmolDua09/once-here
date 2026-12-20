import { ArcDivider, Logo } from "@/components/paper";

// Temporary home until the real landing page is built in Phase 2.
export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-6 text-center">
      <Logo className="max-w-xl" preload />
      <p className="max-w-md text-lg text-graphite/80">Four years. Thousands of moments. We were once here.</p>
      <ArcDivider className="max-w-48" />
      <p className="text-sm text-graphite/60">Under construction. The landing page arrives in Phase 2.</p>
    </main>
  );
}
