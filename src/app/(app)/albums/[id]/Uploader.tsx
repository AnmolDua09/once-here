"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { MAX_FILES_PER_BATCH } from "@/lib/album-schema";
import { ImageError, processImage } from "@/lib/images/process";
import { ACCEPTED_INPUT } from "@/lib/images/sizing";
import { createClient } from "@/lib/supabase/browser";
import { finalizeUpload, prepareUploads } from "../actions";

type Status = "waiting" | "processing" | "uploading" | "done" | "duplicate" | "failed";
type Item = { id: string; file: File; status: Status; message?: string };

const CONCURRENCY = 3;

const label: Record<Status, string> = {
  waiting: "Waiting",
  processing: "Preparing",
  uploading: "Uploading",
  done: "Done",
  duplicate: "Already uploaded",
  failed: "Failed",
};

/**
 * Bulk upload with per-file progress and retry.
 * Each file: resize + strip metadata in the browser → ask the server for signed URLs →
 * upload both files straight to storage → ask the server to verify and finish.
 */
export function Uploader({ albumId }: { albumId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [running, setRunning] = useState(false);

  const update = (id: string, patch: Partial<Item>) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  async function uploadOne(item: Item) {
    try {
      update(item.id, { status: "processing", message: undefined });
      const img = await processImage(item.file);

      update(item.id, { status: "uploading" });
      const prepared = await prepareUploads(albumId, [
        { clientId: item.id, hash: img.hash, width: img.width, height: img.height, thumbType: img.thumbType },
      ]);
      if ("error" in prepared) throw new Error(prepared.error);
      const p = prepared[0];
      if (p.status !== "ok") {
        if (p.status === "duplicate") return update(item.id, { status: "duplicate", message: p.message });
        throw new Error(p.message);
      }

      const bucket = createClient().storage.from("photos");
      const [full, thumb] = await Promise.all([
        bucket.uploadToSignedUrl(p.full.path, p.full.token, img.full, { contentType: "image/jpeg", upsert: true }),
        bucket.uploadToSignedUrl(p.thumb.path, p.thumb.token, img.thumb, { contentType: img.thumbType, upsert: true }),
      ]);
      if (full.error || thumb.error) throw new Error("Network problem while uploading");

      const done = await finalizeUpload(p.photoId);
      if (!done.ok) throw new Error(done.message);
      update(item.id, { status: "done" });
    } catch (e) {
      const message = e instanceof ImageError || e instanceof Error ? e.message : "Something went wrong";
      update(item.id, { status: "failed", message });
    }
  }

  async function run(queue: Item[]) {
    setRunning(true);
    let next = 0;
    const worker = async () => {
      while (next < queue.length) await uploadOne(queue[next++]);
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
    setRunning(false);
    router.refresh(); // show the new photos in the grid
  }

  function onPick(files: FileList | null) {
    if (!files?.length) return;
    const picked = Array.from(files).slice(0, MAX_FILES_PER_BATCH);
    const newItems: Item[] = picked.map((file) => ({ id: crypto.randomUUID(), file, status: "waiting" }));
    setItems(newItems);
    if (inputRef.current) inputRef.current.value = "";
    void run(newItems);
  }

  const failed = items.filter((i) => i.status === "failed");
  const finished = items.filter((i) => ["done", "duplicate", "failed"].includes(i.status)).length;
  const progress = items.length ? Math.round((finished / items.length) * 100) : 0;

  return (
    <div className="bg-white p-5 shadow-paper">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Add photos</h2>
          <p className="text-sm text-graphite/60">Up to {MAX_FILES_PER_BATCH} at a time. Location data is removed before upload.</p>
        </div>
        <label className={running ? "pointer-events-none opacity-50" : ""}>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_INPUT}
            multiple
            className="sr-only"
            disabled={running}
            onChange={(e) => onPick(e.target.files)}
          />
          <span className="inline-flex h-11 cursor-pointer items-center rounded-[3px] bg-pencil px-5 text-[15px] font-medium text-graphite shadow-paper hover:bg-[#ff7a1f]">
            Choose photos
          </span>
        </label>
      </div>

      {items.length > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span>
              {finished} of {items.length} finished
            </span>
            {!running && failed.length > 0 && (
              <Button size="sm" variant="secondary" onClick={() => void run(failed)}>
                Retry {failed.length} failed
              </Button>
            )}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-graph/50" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
          <ul className="mt-3 max-h-56 divide-y divide-graph/60 overflow-y-auto text-sm">
            {items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 py-1.5">
                <span className="truncate text-graphite/80">{it.file.name}</span>
                <span
                  className={
                    it.status === "failed"
                      ? "shrink-0 text-red-700"
                      : it.status === "done"
                        ? "shrink-0 text-ink"
                        : "shrink-0 text-graphite/60"
                  }
                  title={it.message}
                >
                  {label[it.status]}
                  {it.message && it.status !== "duplicate" ? `: ${it.message}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
