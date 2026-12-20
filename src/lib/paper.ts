/**
 * Deterministic "imperfection" for scrapbook items.
 *
 * Each photo gets a small rotation and maybe a piece of tape, derived from its id.
 * Using a hash (not Math.random) means the same photo always looks the same, so
 * server and client render identically and nothing jumps around on reload.
 */

/** FNV-1a 32-bit hash: small, fast, and good enough for spreading values out. */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** A rotation in degrees between -maxDegrees and +maxDegrees, rounded to 0.1. */
export function tiltFor(id: string, maxDegrees = 2.5): number {
  const unit = (hashString(id) % 1001) / 1000; // 0..1
  return Math.round((unit * 2 - 1) * maxDegrees * 10) / 10;
}

export type TapePosition = "top" | "top-left" | "top-right";

/** About one item in `oneIn` gets tape; returns where it goes, or null. */
export function tapeFor(id: string, oneIn = 4): TapePosition | null {
  const h = hashString(`tape:${id}`);
  if (h % oneIn !== 0) return null;
  const positions: TapePosition[] = ["top", "top-left", "top-right"];
  return positions[Math.floor(h / oneIn) % positions.length];
}
