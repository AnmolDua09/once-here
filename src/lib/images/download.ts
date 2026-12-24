"use client";

import { downloadZip } from "client-zip";

export const MAX_DOWNLOAD = 30;

/** Fetch photos a few at a time, so a phone isn't holding 30 connections open. */
export async function fetchPhotoFiles(items: { id: string; url: string }[], onProgress: (done: number) => void): Promise<File[]> {
  const files: File[] = new Array(items.length);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      const res = await fetch(items[i].url);
      if (!res.ok) throw new Error("A photo couldn't be downloaded. Please try again.");
      files[i] = new File([await res.blob()], `once-here-${items[i].id.slice(0, 8)}.jpg`, { type: "image/jpeg" });
      onProgress(++done);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));
  return files;
}

/** True on phones, where the share sheet can save straight to the photo library. */
export function canShareToPhone(files: File[]): boolean {
  return matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files });
}

export async function saveAsZip(files: File[]) {
  const blob = await downloadZip(files).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "once-here-photos.zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
