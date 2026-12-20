import { describe, expect, it } from "vitest";
import { hashString, tapeFor, tiltFor } from "./paper";

describe("tiltFor", () => {
  it("is deterministic for the same id", () => {
    expect(tiltFor("photo-123")).toBe(tiltFor("photo-123"));
  });

  it("stays within the requested range", () => {
    for (let i = 0; i < 500; i++) {
      const t = tiltFor(`id-${i}`, 2.5);
      expect(t).toBeGreaterThanOrEqual(-2.5);
      expect(t).toBeLessThanOrEqual(2.5);
    }
  });

  it("spreads values out instead of clustering", () => {
    const values = new Set(Array.from({ length: 200 }, (_, i) => tiltFor(`id-${i}`)));
    expect(values.size).toBeGreaterThan(20);
  });
});

describe("tapeFor", () => {
  it("tapes roughly one in four items", () => {
    const taped = Array.from({ length: 2000 }, (_, i) => tapeFor(`p${i}`)).filter(Boolean);
    expect(taped.length).toBeGreaterThan(350);
    expect(taped.length).toBeLessThan(650);
  });

  it("is deterministic", () => {
    expect(tapeFor("abc")).toBe(tapeFor("abc"));
  });
});

describe("hashString", () => {
  it("returns an unsigned 32-bit integer", () => {
    const h = hashString("once here");
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });
});
