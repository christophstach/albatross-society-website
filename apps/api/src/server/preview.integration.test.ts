import { describe, expect, it, vi } from "vitest";
import { isPreviewPath, renderPreview } from "./preview.ts";

const cover = "/images/og/covers/across-iberia-v1/coast.webp.jpg";
const transform = vi.fn();

function envWith(output: () => { response: () => Response }) {
  transform.mockReset().mockReturnValue({ output });
  return {
    MEDIA: {
      get: () => ({ body: new ArrayBuffer(4) }),
      put: vi.fn(),
      delete: vi.fn(),
      list: vi.fn(),
    },
    IMAGES: { input: () => ({ transform }) },
  };
}

describe("preview images", () => {
  it("renders an uploaded cover as a fixed-size JPEG", async () => {
    const env = envWith(() => ({ response: () => new Response("cover") }));
    const response = await renderPreview(cover, env);
    expect(transform).toHaveBeenCalledWith({ width: 1200, height: 630, fit: "cover" });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=86400");
    expect(await response.text()).toBe("cover");
  });

  it("answers 404 without caching when it cannot render the cover", async () => {
    const working = envWith(() => ({ response: () => new Response("cover") }));
    const responses = await Promise.all([
      renderPreview(cover, { MEDIA: working.MEDIA }),
      renderPreview(cover, { ...working, MEDIA: { ...working.MEDIA, get: () => null } }),
      renderPreview("/images/og/covers/other-v1/coast.webp.jpg", working),
      renderPreview("/images/og/covers/journeys-v1/coast.svg.jpg", working),
      renderPreview(
        cover,
        envWith(() => {
          throw new Error("invalid image");
        }),
      ),
    ]);
    for (const response of responses) {
      expect(response.status).toBe(404);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
    }
  });

  it("recognizes only preview paths", () => {
    expect(isPreviewPath(cover)).toBe(true);
    expect(isPreviewPath("/images/og/across-iberia-v1.jpg")).toBe(false);
  });
});
