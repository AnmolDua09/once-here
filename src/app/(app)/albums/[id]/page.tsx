import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArcDivider, Handwritten } from "@/components/paper";
import { getCurrentProfile } from "@/lib/auth";
import { formatEventDate, getAlbum, listAlbumPhotos, PHOTOS_PER_PAGE } from "@/lib/albums";
import { listFriends } from "@/lib/social";
import { AlbumControls } from "./AlbumControls";
import { PhotoGrid } from "./PhotoGrid";
import { Uploader } from "./Uploader";

export async function generateMetadata({ params }: PageProps<"/albums/[id]">): Promise<Metadata> {
  const album = await getAlbum((await params).id);
  return { title: album?.title ?? "Album" };
}

export default async function AlbumPage({ params, searchParams }: PageProps<"/albums/[id]">) {
  const { id } = await params;
  const pageParam = (await searchParams).page;
  const page = Math.max(0, Number(typeof pageParam === "string" ? pageParam : 0) || 0);

  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [profile, album] = await Promise.all([getCurrentProfile(), getAlbum(id)]);
  if (!album) notFound(); // RLS hides albums you can't see, so this also covers "not yours"

  const isOwner = album.owner_id === profile?.id;
  const [{ photos, total }, friends] = await Promise.all([listAlbumPhotos(id, page), isOwner ? listFriends() : Promise.resolve([])]);
  const pages = Math.ceil(total / PHOTOS_PER_PAGE);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <Link href="/albums" className="text-sm text-graphite/60 hover:text-ink">
        ← Albums
      </Link>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight">{album.title}</h1>
          <p className="mt-1 text-sm text-graphite/60">
            {[formatEventDate(album.event_date), `${total} photo${total === 1 ? "" : "s"}`, album.visibility === "friends" ? "Shared with friends" : isOwner ? "Private" : null].filter(Boolean).join(" · ")}
          </p>
          {album.description && <Handwritten as="p" className="mt-3 text-2xl">{album.description}</Handwritten>}
        </div>
        {isOwner && <AlbumControls album={album} />}
      </header>

      {isOwner && (
        <div className="mt-8">
          <Uploader albumId={album.id} />
        </div>
      )}

      <ArcDivider className="mx-auto my-10 max-w-xs" />

      {photos.length === 0 ? (
        <Handwritten as="p" className="py-10 text-center text-3xl">empty pages, waiting for memories…</Handwritten>
      ) : (
        <PhotoGrid photos={photos} canManage={isOwner} friends={isOwner ? friends : undefined} />
      )}

      {pages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-4 text-sm" aria-label="Pages">
          {page > 0 && <Link href={`?page=${page - 1}`} className="text-ink underline-offset-4 hover:underline">← Newer</Link>}
          <span className="text-graphite/60">
            Page {page + 1} of {pages}
          </span>
          {page < pages - 1 && <Link href={`?page=${page + 1}`} className="text-ink underline-offset-4 hover:underline">Older →</Link>}
        </nav>
      )}
    </main>
  );
}
