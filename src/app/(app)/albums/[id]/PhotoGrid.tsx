"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Polaroid } from "@/components/paper";
import { ArcLoader } from "@/components/paper/ArcLoader";
import type { PhotoTile } from "@/lib/albums";
import type { Person } from "@/lib/social";
import { Button } from "@/components/ui/Button";
import { MAX_DOWNLOAD } from "@/lib/images/download";
import { deletePhoto, getFullPhotoUrl, getPhotoTags, removeMeFromPhoto, reportPhoto, setPhotoTag } from "../actions";
import { SelectionBar } from "./SelectionBar";

type GridProps = {
  photos: PhotoTile[];
  /** The uploader: can delete and tag. */
  canManage: boolean;
  /** Friends the uploader can tag (only passed to the uploader). */
  friends?: Person[];
  /** On "Memories of me": show "Remove me from this photo". */
  canRemoveSelf?: boolean;
};

/** Grid of polaroids plus a full-screen viewer (arrow keys, Esc). */
export function PhotoGrid({ photos, canManage, friends, canRemoveSelf }: GridProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [selected, setSelected] = useState<string[] | null>(null); // null = not selecting

  function onTile(index: number, id: string) {
    if (!selected) return setOpen(index);
    if (selected.includes(id)) setSelected(selected.filter((s) => s !== id));
    else if (selected.length < MAX_DOWNLOAD) setSelected([...selected, id]);
  }

  return (
    <>
      {selected ? (
        <SelectionBar ids={selected} onClear={() => setSelected(null)} onDone={() => setSelected(null)} />
      ) : (
        <div className="mb-4 flex justify-end">
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Select photos</Button>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onTile(i, p.id)}
              className={`relative block w-full text-left ${selected?.includes(p.id) ? "outline-3 outline-offset-2 outline-pencil" : ""}`}
              aria-label={selected ? "Select photo" : "Open photo"}
              aria-pressed={selected ? selected.includes(p.id) : undefined}
            >
              <Polaroid id={p.id} caption={p.caption} tilted={!selected} tape={selected ? false : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL; thumbnail is already small */}
                <img src={p.thumbUrl} alt={p.caption ?? ""} loading="lazy" decoding="async" className="size-full object-cover" />
              </Polaroid>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && photos[open] && (
        <Viewer
          photos={photos}
          index={open}
          canManage={canManage}
          friends={friends}
          canRemoveSelf={canRemoveSelf}
          key={photos[open].id}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

function Viewer({
  photos,
  index,
  canManage,
  friends,
  canRemoveSelf,
  onIndex,
  onClose,
}: {
  photos: PhotoTile[];
  index: number;
  canManage: boolean;
  friends?: Person[];
  canRemoveSelf?: boolean;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const photo = photos[index];
  const router = useRouter();
  const [full, setFull] = useState<{ id: string; url: string | null } | null>(null);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  // Fetch a short-lived URL for the full-size image of the current photo.
  useEffect(() => {
    let live = true;
    getFullPhotoUrl(photo.id).then((url) => live && setFull({ id: photo.id, url }));
    return () => {
      live = false;
    };
  }, [photo.id]);

  const go = useCallback((d: number) => onIndex((index + d + photos.length) % photos.length), [index, onIndex, photos.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [go, onClose]);

  async function download() {
    const url = await getFullPhotoUrl(photo.id, true);
    if (url) window.location.href = url; // signed URL with a download filename
  }

  function remove() {
    if (!confirm("Delete this photo for everyone? This can't be undone.")) return;
    startTransition(async () => {
      const res = await deletePhoto(photo.id);
      if (res.error) return setError(res.error);
      onClose();
      router.refresh();
    });
  }

  function removeMe() {
    if (!confirm("Remove yourself from this photo? It will leave your memories.")) return;
    startTransition(async () => {
      const res = await removeMeFromPhoto(photo.id);
      if (res.error) return setError(res.error);
      onClose();
      router.refresh();
    });
  }

  const [reporting, setReporting] = useState(false);
  const [notice, setNotice] = useState<string>();

  function report(reason: "remove_me" | "inappropriate" | "not_theirs" | "other") {
    setError(undefined);
    startTransition(async () => {
      const res = await reportPhoto(photo.id, reason);
      if (res.error) return setError(res.error);
      setReporting(false);
      setNotice("Reported. The person who runs once here will review it. The uploader isn't told who reported.");
    });
  }

  const src = full?.id === photo.id ? full.url : null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 flex flex-col bg-graphite/95 text-paper">
      <div className="flex items-center justify-between gap-2 p-3 text-sm">
        <span className="tabular-nums text-paper/70">
          {index + 1} / {photos.length}
        </span>
        <div className="flex items-center gap-1">
          <button onClick={download} className="rounded-[3px] px-3 py-2 hover:bg-white/10">
            Download
          </button>
          {canRemoveSelf && (
            <button onClick={removeMe} disabled={busy} className="rounded-[3px] px-3 py-2 hover:bg-white/10 disabled:opacity-50">
              Remove me
            </button>
          )}
          {!canManage && (
            <button onClick={() => setReporting((r) => !r)} aria-expanded={reporting} className="rounded-[3px] px-3 py-2 hover:bg-white/10">
              Report
            </button>
          )}
          {canManage && (
            <button onClick={remove} disabled={busy} className="rounded-[3px] px-3 py-2 text-orange-300 hover:bg-white/10 disabled:opacity-50">
              {busy ? "Deleting…" : "Delete"}
            </button>
          )}
          <button onClick={onClose} className="rounded-[3px] px-3 py-2 hover:bg-white/10" aria-label="Close viewer">
            ✕
          </button>
        </div>
      </div>
      {error && <p className="px-4 text-sm text-orange-300">{error}</p>}
      {notice && <p role="status" className="px-4 text-sm text-paper/80">{notice}</p>}
      {reporting && (
        <div className="flex flex-wrap gap-2 px-3 pb-2">
          {(
            [
              ["remove_me", "I want this photo of me taken down"],
              ["inappropriate", "It's inappropriate"],
              ["not_theirs", "It's not theirs to share"],
              ["other", "Something else"],
            ] as const
          ).map(([reason, text]) => (
            <button key={reason} onClick={() => report(reason)} disabled={busy} className="rounded-[3px] border border-white/30 px-3 py-2 text-sm hover:border-white disabled:opacity-50">
              {text}
            </button>
          ))}
        </div>
      )}
      {canManage && friends && <TagBar photoId={photo.id} friends={friends} />}
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-2 sm:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- show the thumbnail instantly, swap to full size when its URL arrives */}
        <img
          key={photo.id}
          src={src ?? photo.thumbUrl}
          alt={photo.caption ?? ""}
          className="max-h-full max-w-full object-contain shadow-lifted"
        />
        {!src && <ArcLoader className="absolute bottom-6 w-28 text-paper" label="Loading full size" />}
        {photos.length > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-1 top-1/2 -translate-y-1/2 p-4 text-3xl text-paper/70 hover:text-paper">
              ‹
            </button>
            <button onClick={() => go(1)} aria-label="Next photo" className="absolute right-1 top-1/2 -translate-y-1/2 p-4 text-3xl text-paper/70 hover:text-paper">
              ›
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** Chips for each friend; tapping one tags/untags them (and shares/unshares the photo). */
function TagBar({ photoId, friends }: { photoId: string; friends: Person[] }) {
  const [tags, setTags] = useState<{ photoId: string; ids: Set<string> } | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let live = true;
    getPhotoTags(photoId).then((ids) => live && setTags({ photoId, ids: new Set(ids) }));
    return () => {
      live = false;
    };
  }, [photoId]);

  const current = tags?.photoId === photoId ? tags.ids : null;

  async function toggle(friendId: string) {
    if (!current) return;
    const on = !current.has(friendId);
    setPendingId(friendId);
    setError(undefined);
    const res = await setPhotoTag(photoId, friendId, on);
    setPendingId(null);
    if (res.error) return setError(res.error);
    const next = new Set(current);
    if (on) next.add(friendId);
    else next.delete(friendId);
    setTags({ photoId, ids: next });
  }

  return (
    <div className="border-t border-white/10 px-3 py-2">
      <p className="mb-1.5 text-xs text-paper/60">
        {friends.length === 0 ? "Add friends to tag them in photos." : "Who's in this photo? Tagging shares it with them."}
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {friends.map((f) => {
          const on = current?.has(f.id) ?? false;
          return (
            <button
              key={f.id}
              onClick={() => toggle(f.id)}
              disabled={!current || pendingId === f.id}
              aria-pressed={on}
              className={
                "shrink-0 rounded-full border px-3 py-1.5 text-sm transition disabled:opacity-50 " +
                (on ? "border-pencil bg-pencil text-graphite" : "border-white/30 text-paper hover:border-white")
              }
            >
              {on ? "✓ " : ""}
              {f.full_name ?? "Friend"}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-orange-300">{error}</p>}
    </div>
  );
}
