import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/paper";
import { requireOnboardedProfile } from "@/lib/auth";
import { unreadCount } from "@/lib/social";
import { signOut } from "../auth/actions";
import { NavLinks } from "./NavLinks";

/** Shell for every signed-in page: top bar on desktop, notebook-tab bar at the bottom on phones. */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const profile = await requireOnboardedProfile();
  const unread = await unreadCount();

  return (
    <div className="min-h-dvh pb-24 sm:pb-0">
      <header className="sticky top-0 z-30 border-b border-graph bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5">
          <Link href="/home" className="w-28" aria-label="once here home">
            <Logo />
          </Link>
          <nav className="hidden sm:block" aria-label="Main">
            <NavLinks variant="top" unread={unread} />
          </nav>
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full">
              {profile.avatar_url ? (
                <Image src={profile.avatar_url} alt="Your account" width={36} height={36} unoptimized className="size-9 rounded-full border-2 border-white shadow-paper" />
              ) : (
                <span className="flex size-9 items-center justify-center rounded-full bg-ink text-sm font-semibold text-paper">
                  {profile.full_name?.[0] ?? "?"}
                </span>
              )}
            </summary>
            <div className="absolute right-0 mt-2 w-56 bg-white p-2 text-sm shadow-lifted">
              <p className="truncate px-3 py-2 font-medium">{profile.full_name}</p>
              <Link href="/friends" className="block px-3 py-2 hover:bg-graph/30">
                Friends
              </Link>
              <Link href="/onboarding" className="block px-3 py-2 hover:bg-graph/30">
                Edit profile
              </Link>
              <form action={signOut}>
                <button className="w-full px-3 py-2 text-left hover:bg-graph/30">Sign out</button>
              </form>
            </div>
          </details>
        </div>
      </header>

      {children}

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-graph bg-paper/95 pb-[env(safe-area-inset-bottom)] sm:hidden">
        <NavLinks variant="bottom" unread={unread} />
      </nav>
    </div>
  );
}
