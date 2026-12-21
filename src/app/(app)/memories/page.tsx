import type { Metadata } from "next";
import { HandArrow, Handwritten } from "@/components/paper";
import { listMemoriesOfMe } from "@/lib/social";
import { PhotoGrid } from "../albums/[id]/PhotoGrid";

export const metadata: Metadata = { title: "Memories of me" };

export default async function MemoriesPage() {
  const photos = await listMemoriesOfMe();

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Memories of me</h1>
      <p className="mt-1 text-sm text-graphite/70">Photos your friends took of you. Open one to download it, or remove yourself from it.</p>

      <div className="mt-8">
        {photos.length === 0 ? (
          <div className="py-8">
            <Handwritten as="p" className="text-3xl">no one has tagged you yet…</Handwritten>
            <p className="mt-2 text-graphite/70">Add your friends, and when they tag you in their photos, they&apos;ll show up here.</p>
            <HandArrow className="mt-3 w-24 rotate-12" />
          </div>
        ) : (
          <PhotoGrid photos={photos} canManage={false} canRemoveSelf />
        )}
      </div>
    </main>
  );
}
