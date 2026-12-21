/** Scale (width, height) so the long edge is at most `maxEdge`. Never upscales. */
export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export const FULL_MAX_EDGE = 2560;
export const THUMB_MAX_EDGE = 480;
export const MAX_INPUT_BYTES = 40 * 1024 * 1024; // phone photos are well under this
export const ACCEPTED_INPUT = "image/jpeg,image/png,image/webp,image/heic,image/heif";
