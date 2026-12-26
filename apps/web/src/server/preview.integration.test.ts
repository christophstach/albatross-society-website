import { describe, it, expect, vi } from "vitest";
import { previewImage } from "../lib/seo";
import { servePreview } from "./preview";

const path = "/journeys/across-iberia";
const base = "https://albatross-society.com";
const fallback = base + "/images/og/across-iberia-v1.jpg";
const custom = base + "/images/og/covers/across-iberia-v1/coast.webp.jpg";
describe("journey sharing", () => {
  it.each([
    undefined,
    "https://outside.example/image.jpg",
    "/api/media/test.svg",
    "/api/media/a..b.jpg",
  ])("uses the designed fallback for %s", (cover) => {
    expect(previewImage(path, cover, base)).toEqual({ url: fallback, custom: false });
  });
  it.each([false, true])("serves JPEGs and falls back on transform failure (%s)", async (fail) => {
    expect(previewImage(path, "/api/media/coast.webp", base)).toEqual({
      url: custom,
      custom: true,
    });
    const transform = vi.fn(() => ({
      output: () => {
        if (fail) throw new Error("invalid image");
        return { response: () => new Response("cover") };
      },
    }));
    const assets = vi.fn((request: Request) => new Response(request.url));
    const env = {
      SITE_URL: base,
      ASSETS: { fetch: assets },
      MEDIA: {
        get: () => ({ body: new ArrayBuffer(4) }),
        put: vi.fn(),
        delete: vi.fn(),
        list: vi.fn(),
      },
      IMAGES: { input: () => ({ transform }) },
    };
    const request = Object.assign(new Request(custom), { runtime: { cloudflare: { env } } });
    const result = await servePreview(
      { request, locals: {}, response: { headers: new Headers() } },
      vi.fn(),
    );
    expect(transform).toHaveBeenCalledWith({ width: 1200, height: 630, fit: "cover" });
    expect(await result.text()).toBe(fail ? fallback : "cover");
    if (!fail) expect(result.headers.get("content-type")).toBe("image/jpeg");
  });
});
