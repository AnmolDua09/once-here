import { Handwritten } from "@/components/paper";
import { signOut } from "../auth/actions";

export default function BannedPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5">
      <div className="relative max-w-sm bg-white p-8 text-center shadow-lifted">
        <span className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 bg-tape" aria-hidden />
        <Handwritten as="p" className="text-3xl">this notebook is closed to you</Handwritten>
        <p className="mt-3 text-sm text-graphite/70">
          Your account has been suspended after a report. If you think this is a mistake, contact the person who runs once here.
        </p>
        <form action={signOut} className="mt-6">
          <button className="text-sm font-medium text-ink underline underline-offset-4">Sign out</button>
        </form>
      </div>
    </main>
  );
}
