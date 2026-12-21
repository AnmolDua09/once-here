import type { Metadata } from "next";
import Link from "next/link";
import { HandArrow, Handwritten, NotebookCover, type CoverColour } from "@/components/paper";
import { formatEventDate, listMyAlbums } from "@/lib/albums";
import { createAlbum } from "./actions";
import { AlbumForm } from "./AlbumForm";

export const metadata: Metadata = { title: "My albums" };

const colours: CoverColour[] = ["ink", "kraft", "graphite", "graph"];

export default async function AlbumsPage() {
  const albums = await listMyAlbums();

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My albums</h1>
          <p className="mt-1 text-sm text-graphite/70">Only you can see these until you share photos (coming next).</p>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_320px]">
        <section aria-label="Albums">
          {albums.length === 0 ? (
            <div className="flex flex-col items-start gap-2 py-6">
              <Handwritten as="p" className="text-3xl">no albums yet…</Handwritten>
              <p className="text-graphite/70">Start one for a trip, a fest or just a regular Tuesday.</p>
              <HandArrow className="ml-24 mt-2 hidden w-28 lg:block" />
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3">
              {albums.map((a, i) => (
                <li key={a.id}>
                  <Link href={`/albums/${a.id}`} className="block focus-visible:outline-offset-4">
                    <NotebookCover
                      id={a.id}
                      title={a.title}
                      colour={colours[i % colours.length]}
                      photoUrl={a.coverUrl}
                      meta={[formatEventDate(a.event_date), `${a.photoCount} photo${a.photoCount === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="h-fit bg-white p-6 shadow-paper" id="new">
          <h2 className="mb-4 text-lg font-semibold">New album</h2>
          <AlbumForm action={createAlbum} submitLabel="Create album" />
        </aside>
      </div>
    </main>
  );
}
