import { beforeEach, describe, expect, it, vi } from "vitest";
import { previewImage } from "../lib/seo";
import { apiEvent } from "./api-event.mock.ts";
import type { ApiBinding } from "./env.ts";
import { servePreview } from "./preview.ts";

const base = "https://albatross-society.com";
const custom = base + "/images/og/covers/across-iberia-v1/coast.webp.jpg";
// Fetched responses have immutable headers, like this one. It also shows the requested address.
const assets = vi.fn(async (request: Request) => Response.redirect(request.url));
const page = vi.fn(async () => new Response("page"));

const down = async () => {
  throw new Error("down");
};

const preview = (url: string, api?: ApiBinding["fetch"]) =>
  servePreview(apiEvent(new Request(url), api, { ASSETS: { fetch: assets } }), page);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("journey sharing", () => {
  it("sends the cover that the API rendered", async () => {
    const image = previewImage("/journeys/across-iberia", "/api/media/coast.webp", base);
    expect(image).toEqual({ url: custom, custom: true });
    const api = vi.fn<ApiBinding["fetch"]>(
      async () => new Response("cover", { headers: { "Content-Type": "image/jpeg" } }),
    );
    const response = await preview(custom, api);
    expect(await response.text()).toBe("cover");
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(api.mock.calls[0]?.[0].url).toBe(custom);
    expect(assets).not.toHaveBeenCalled();
  });

  it.each([
    ["has no cover", async () => Response.json({ error: "Not found" }, { status: 404 })],
    ["fails", down],
    ["is not bound", undefined],
  ])("sends the static image when the API %s", async (_name, api) => {
    const response = await preview(custom, api);
    expect(response.headers.get("Location")).toBe(base + "/images/og/across-iberia-v1.jpg");
    expect(() => response.headers.set("X-Robots-Tag", "noindex")).not.toThrow();
  });

  it("leaves other addresses to the website", async () => {
    const api = vi.fn<ApiBinding["fetch"]>();
    for (const path of ["other-v1/coast.webp.jpg", "journeys-v1/coast.svg.jpg", "journeys-v1/"]) {
      // oxlint-disable-next-line no-await-in-loop -- The requests share one stand-in API.
      expect(await (await preview(base + "/images/og/covers/" + path, api)).text()).toBe("page");
    }
    expect(api).not.toHaveBeenCalled();
  });
});
