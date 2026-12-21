"use client";

import { fitWithin, FULL_MAX_EDGE, MAX_INPUT_BYTES, THUMB_MAX_EDGE } from "./sizing";

export type ProcessedImage = {
  hash: string; // SHA-256 of the original file, for duplicate detection
  full: Blob; // JPEG, long edge ≤ 2560 px
  thumb: Blob; // WebP (or JPEG where the browser can't make WebP), ≈ 480 px
  thumbType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
};

export class ImageError extends Error {}

async function sha256Hex(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ImageError("Couldn't encode image"))), type, quality),
  );
}

function draw(bitmap: ImageBitmap, maxEdge: number): HTMLCanvasElement {
  const size = fitWithin(bitmap.width, bitmap.height, maxEdge);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageError("Canvas not available");
  ctx.fillStyle = "#ffffff"; // PNGs with transparency become white, not black
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, size.width, size.height);
  return canvas;
}

/**
 * Turn a phone photo into the two files we store.
 * Drawing onto a canvas and re-encoding keeps only the pixels, so EXIF metadata
 * (including GPS location) is not carried over. Rotation from EXIF is applied first,
 * so photos still appear the right way up.
 */
export async function processImage(file: File): Promise<ProcessedImage> {
  if (file.size > MAX_INPUT_BYTES) throw new ImageError("File is larger than 40 MB");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const heic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
    throw new ImageError(heic ? "HEIC isn't supported in this browser. Upload from Safari or export as JPEG." : "Not a supported image");
  }

  try {
    const [hash, full, thumbCanvas] = await Promise.all([
      sha256Hex(file),
      toBlob(draw(bitmap, FULL_MAX_EDGE), "image/jpeg", 0.85),
      Promise.resolve(draw(bitmap, THUMB_MAX_EDGE)),
    ]);
    let thumb = await toBlob(thumbCanvas, "image/webp", 0.8);
    // Some browsers silently return PNG when they can't encode WebP; fall back to JPEG.
    if (thumb.type !== "image/webp") thumb = await toBlob(thumbCanvas, "image/jpeg", 0.8);
    const size = fitWithin(bitmap.width, bitmap.height, FULL_MAX_EDGE);
    return { hash, full, thumb, thumbType: thumb.type as ProcessedImage["thumbType"], width: size.width, height: size.height };
  } finally {
    bitmap.close();
  }
}
