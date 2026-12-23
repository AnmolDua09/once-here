import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArcDivider, Handwritten, Logo } from "@/components/paper";
import { CameraSketch } from "@/components/paper/Sketches";
import { getCurrentProfile } from "@/lib/auth";
import { signInWithGoogle } from "../auth/actions";

export const metadata: Metadata = { title: "Sign in" };

const errors: Record<string, string> = {
  start: "Couldn't start Google sign-in. Please try again.",
  callback: "Sign-in didn't finish. Please try again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentProfile()) redirect("/home");
  const { error } = await searchParams;
  const message = typeof error === "string" ? errors[error] : undefined;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-12">
      <CameraSketch className="absolute -right-20 -top-8 w-56 rotate-12 opacity-90 sm:right-6 sm:top-6 sm:w-64" />

      <div className="ink-in relative w-full max-w-sm bg-white px-7 pb-8 pt-9 shadow-lifted">
        {/* masking tape holding the card to the page */}
        <span className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-2 bg-tape" aria-hidden />
        <Logo className="mx-auto max-w-56" preload />
        <ArcDivider className="mx-auto my-5 max-w-40" />
        <h1 className="text-center text-xl font-semibold">Sign in to open the notebook</h1>
        <p className="mt-2 text-center text-sm text-graphite/70">
          We only use your Google account to know it&apos;s you. We never post anything.
        </p>

        {message && (
          <p role="alert" className="mt-5 border-l-2 border-red-700 bg-red-50 px-3 py-2 text-sm text-red-800">
            {message}
          </p>
        )}

        <form action={signInWithGoogle} className="mt-6">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-3 rounded-[3px] border-[1.5px] border-graphite/20 bg-white text-[15px] font-medium text-graphite shadow-paper transition hover:border-ink active:translate-y-px"
          >
            <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
            </svg>
            Continue with Google
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-graphite/60">
          By continuing you agree to the <Link href="/terms" className="underline underline-offset-4 hover:text-ink">Terms</Link> and{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">Privacy Policy</Link>.
        </p>

        <Handwritten as="p" className="mt-4 text-center text-xl">
          new here? same button ✏️
        </Handwritten>
      </div>
    </main>
  );
}
