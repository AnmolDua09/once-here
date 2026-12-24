"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { canShareToPhone, fetchPhotoFiles, MAX_DOWNLOAD, saveAsZip } from "@/lib/images/download";
import { getDownloadUrls } from "../actions";

/** Bar shown while selecting photos. Phones get the share sheet, computers get a zip. */
export function SelectionBar({ ids, onClear, onDone }: { ids: string[]; onClear: () => void; onDone: () => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [ready, setReady] = useState<{ key: string; files: File[] } | null>(null);
  const [error, setError] = useState<string>();
  const key = ids.join(",");
  const shareable = ready?.key === key ? ready.files : null;

  async function prepare() {
    setError(undefined);
    setProgress(0);
    try {
      const items = await getDownloadUrls(ids);
      if (items.length !== ids.length) throw new Error("Some photos are no longer available. Refresh the page and try again.");
      const files = await fetchPhotoFiles(items, setProgress);
      // Browsers only open the share sheet directly after a tap, so phones get a second button.
      if (canShareToPhone(files)) setReady({ key, files });
      else {
        await saveAsZip(files);
        onDone();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed.");
    } finally {
      setProgress(null);
    }
  }

  async function share(files: File[]) {
    try {
      await navigator.share({ files });
      onDone();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setError("Couldn't open the share sheet. Try fewer photos.");
    }
  }

  return (
    <div className="sticky top-16 z-20 mb-5 flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 shadow-paper">
      <p className="text-sm" role="status">
        {error ?? (progress !== null ? `Getting ${progress} of ${ids.length}…` : `${ids.length} selected (up to ${MAX_DOWNLOAD})`)}
      </p>
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" onClick={onClear} disabled={progress !== null}>Cancel</Button>
        {shareable ? (
          <Button size="sm" variant="accent" onClick={() => void share(shareable)}>Save to phone</Button>
        ) : (
          <Button size="sm" onClick={() => void prepare()} disabled={ids.length === 0 || progress !== null}>Download</Button>
        )}
      </div>
    </div>
  );
}
