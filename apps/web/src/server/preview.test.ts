import { describe, it, expect } from "vitest";
import { previewImage } from "../lib/seo";

const path = "/journeys/across-iberia";
const base = "https://albatross-society.com";
const fallback = base + "/images/og/across-iberia-v1.jpg";
describe("journey sharing", () => {
  it.each([
    undefined,
    "https://outside.example/image.jpg",
    "/api/media/test.svg",
    "/api/media/a..b.jpg",
  ])("uses the designed fallback for %s", (cover) => {
    expect(previewImage(path, cover, base)).toEqual({ url: fallback, custom: false });
  });
});
