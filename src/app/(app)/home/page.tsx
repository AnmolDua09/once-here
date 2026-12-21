import type { Metadata } from "next";
import Link from "next/link";
import { ArcDivider, Handwritten, NotebookCover, type CoverColour } from "@/components/paper";
import { ButtonLink } from "@/components/ui/Button";
import { getCurrentProfile } from "@/lib/auth";
import { listFriendsAlbums, listMyAlbums } from "@/lib/albums";
import { listMemoriesOfMe } from "@/lib/social";

export const metadata: Metadata = { title: "Home" };

const colours: CoverColour[] = ["ink", "kraft", "graphite", "graph"];

export default async function HomePage() {
  const [profile, albums, friendsAlbums, memories] = await Promise.all([getCurrentProfile(), listMyAlbums(4), listFriendsAlbums(8), listMemoriesOfMe()]);
  const firstName = profile?.full_name?.split(" ")[0] ?? "friend";

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <Handwritten as="p" className="text-4xl">hey {firstName}!</Handwritten>
      <p className="mt-1 text-graphite/70">
        {[profile?.college, profile?.grad_year ? `Class of ${profile.grad_year}` : null].filter(Boolean).join(" · ")}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/albums#new" variant="accent">
          Upload photos
        </ButtonLink>
        <ButtonLink href="/albums" variant="secondary">
          My albums
        </ButtonLink>
      </div>

      <ArcDivider className="my-10 max-w-xs" />

      <section>
        <div className="mb-5 flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Recent albums</h2>
          {albums.length > 0 && (
            <Link href="/albums" className="text-sm text-ink underline-offset-4 hover:underline">
              See all
            </Link>
          )}
        </div>
        {albums.length === 0 ? (
          <Handwritten as="p" className="text-2xl">nothing here yet. make your first album →</Handwritten>
        ) : (
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {albums.map((a, i) => (
              <li key={a.id}>
                <Link href={`/albums/${a.id}`}>
                  <NotebookCover id={a.id} title={a.title} colour={colours[i % colours.length]} photoUrl={a.coverUrl} meta={`${a.photoCount} photos`} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {memories.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="text-xl font-semibold">Recently shared with you</h2>
            <Link href="/memories" className="text-sm text-ink underline-offset-4 hover:underline">See all {memories.length}</Link>
          </div>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {memories.slice(0, 6).map((p) => (
              <li key={p.id}>
                <Link href="/memories" className="block bg-white p-1.5 shadow-paper">
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed thumbnail URL */}
                  <img src={p.thumbUrl} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="mb-5 text-xl font-semibold">From your friends</h2>
        {friendsAlbums.length === 0 ? (
          <p className="text-sm text-graphite/70">
            When friends share albums with friends, they appear here. <Link href="/friends" className="text-ink underline underline-offset-4">Add friends</Link>
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {friendsAlbums.map((a, i) => (
              <li key={a.id}>
                <Link href={`/albums/${a.id}`}>
                  <NotebookCover id={a.id} title={a.title} colour={colours[(i + 1) % colours.length]} photoUrl={a.coverUrl} meta={a.ownerName ? `by ${a.ownerName.split(" ")[0]}` : undefined} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
