import { describe, expect, it } from "vitest";
import { fitWithin } from "./sizing";

describe("fitWithin", () => {
  it("shrinks a landscape photo by its width", () => {
    expect(fitWithin(4032, 3024, 2560)).toEqual({ width: 2560, height: 1920 });
  });
  it("shrinks a portrait photo by its height", () => {
    expect(fitWithin(3024, 4032, 480)).toEqual({ width: 360, height: 480 });
  });
  it("never upscales a small photo", () => {
    expect(fitWithin(800, 600, 2560)).toEqual({ width: 800, height: 600 });
  });
});
