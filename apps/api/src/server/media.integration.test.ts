import type { ImagesBinding, R2Bucket, R2Object, R2ObjectBody } from "@cloudflare/workers-types";
import type { APIEvent } from "./api/types.ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getMediaRoute } from "./api/routes/media/[key].ts";
import {
  deleteMedia,
  getMediaObject,
  listMedia,
  resetInMemoryMediaStore,
  uploadMedia,
} from "./media.ts";

function createMockR2Bucket() {
  const store = new Map<
    string,
    {
      body: ArrayBuffer;
      httpMetadata?: { contentType?: string; cacheControl?: string };
      customMetadata?: Record<string, string>;
      uploaded: Date;
      etag: string;
    }
  >();

  const bucket = {
    put: vi.fn(
      async (
        key: string,
        value: ArrayBuffer,
        options?: {
          httpMetadata?: { contentType?: string; cacheControl?: string };
          customMetadata?: Record<string, string>;
        },
      ) => {
        store.set(key, {
          body: value,
          ...(options?.httpMetadata !== undefined ? { httpMetadata: options.httpMetadata } : {}),
          ...(options?.customMetadata !== undefined
            ? { customMetadata: options.customMetadata }
            : {}),
          uploaded: new Date("2026-06-01T12:00:00.000Z"),
          etag: `etag-${key}`,
        });
        return {} as R2Object;
      },
    ),
    get: vi.fn(async (key: string) => {
      const entry = store.get(key);
      if (!entry) return null;
      return {
        key,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(new Uint8Array(entry.body));
            controller.close();
          },
        }),
        size: entry.body.byteLength,
        etag: entry.etag,
        httpEtag: `"${entry.etag}"`,
        httpMetadata: entry.httpMetadata,
        customMetadata: entry.customMetadata,
        uploaded: entry.uploaded,
      } as unknown as R2ObjectBody;
    }),
    head: vi.fn(async (key: string) => {
      const entry = store.get(key);
      if (!entry) return null;
      return { key, size: entry.body.byteLength } as R2Object;
    }),
    delete: vi.fn(async (key: string) => {
      store.delete(key);
    }),
    list: vi.fn(async () => ({
      objects: [...store.entries()].map(([key, entry]) => ({
        key,
        size: entry.body.byteLength,
        uploaded: entry.uploaded,
        httpMetadata: entry.httpMetadata,
        customMetadata: entry.customMetadata,
      })),
      truncated: false,
      delimitedPrefixes: [],
    })),
  };

  return { bucket: bucket as unknown as R2Bucket, mocks: bucket };
}

describe("src/server/media", () => {
  beforeEach(() => {
    resetInMemoryMediaStore();
  });

  describe("R2 bucket integration", () => {
    it("stores, lists, retrieves, and deletes objects through R2Bucket", async () => {
      const { bucket, mocks } = createMockR2Bucket();
      const file = new File([new Uint8Array([9, 8, 7])], "Course View.jpg", {
        type: "image/jpeg",
      });

      const uploaded = await uploadMedia(bucket, file);
      expect(uploaded.ok).toBe(true);
      if (!uploaded.ok) return;

      expect(mocks.put).toHaveBeenCalledTimes(1);

      const listed = await listMedia(bucket);
      expect(listed).toHaveLength(1);
      expect(listed[0]?.key).toBe(uploaded.asset.key);
      expect(listed[0]?.contentType).toBe("image/jpeg");

      const obj = await getMediaObject(bucket, uploaded.asset.key);
      expect(obj?.key).toBe(uploaded.asset.key);
      expect(obj?.etag).toBe(`"etag-${uploaded.asset.key}"`);

      expect(await deleteMedia(bucket, uploaded.asset.key)).toBe(true);
      expect(await deleteMedia(bucket, uploaded.asset.key)).toBe(false);
    });
  });

  describe("GET /api/media/[key]", () => {
    it("returns 400 for invalid key, 404 for missing object, 200 with cache headers, and 304 on ETag match", async () => {
      const invalidRes = (await getMediaRoute({
        request: new Request("https://albatross-society.com/api/media/..%2Fevil.webp"),
        params: { key: "../evil.webp" },
      } as APIEvent)) as Response;
      expect(invalidRes.status).toBe(400);

      const missingRes = (await getMediaRoute({
        request: new Request("https://albatross-society.com/api/media/missing.webp"),
        params: { key: "missing.webp" },
      } as APIEvent)) as Response;
      expect(missingRes.status).toBe(404);

      const file = new File([new Uint8Array([10, 20, 30])], "sample.png", { type: "image/png" });
      const uploaded = await uploadMedia(undefined, file);
      expect(uploaded.ok).toBe(true);
      if (!uploaded.ok) return;

      const okRes = (await getMediaRoute({
        request: new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}`),
        params: { key: uploaded.asset.key },
      } as APIEvent)) as Response;
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get("Content-Type")).toBe("image/png");
      expect(okRes.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
      expect(okRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
      const etag = okRes.headers.get("ETag");
      expect(etag).toBeTruthy();

      const notModifiedRes = (await getMediaRoute({
        request: new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}`, {
          headers: { "If-None-Match": etag! },
        }),
        params: { key: uploaded.asset.key },
      } as APIEvent)) as Response;
      expect(notModifiedRes.status).toBe(304);
    });

    it("lets middleware add headers to an edge cache hit without mutating the cached image", async () => {
      const cached = new Response(new Uint8Array([9, 8]), {
        headers: { "Content-Type": "image/avif", ETag: '"cached"', Vary: "Accept" },
      });
      vi.stubGlobal("caches", { default: { match: vi.fn().mockResolvedValue(cached) } });
      try {
        const response = await getMediaRoute({
          request: new Request("https://albatross-society.com/api/media/photo.webp?w=640", {
            headers: { Accept: "image/avif" },
          }),
          params: { key: "photo.webp" },
          context: { cloudflare: { env: { IMAGES: { input: vi.fn() } } } },
        });

        response.headers.set("X-Frame-Options", "SAMEORIGIN");
        expect(cached.headers.has("X-Frame-Options")).toBe(false);
        expect(response.status).toBe(200);
        expect(response.headers.get("ETag")).toBe('"cached"');
        expect(response.headers.get("Content-Type")).toBe("image/avif");
        expect(response.headers.get("Vary")).toBe("Accept");
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([9, 8]));
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it("transforms via Cloudflare IMAGES binding when query params are present and falls back on error", async () => {
      const file = new File([new Uint8Array([1, 2, 3, 4])], "golf.jpg", { type: "image/jpeg" });
      const uploaded = await uploadMedia(undefined, file);
      expect(uploaded.ok).toBe(true);
      if (!uploaded.ok) return;

      const transformSpy = vi.fn();
      const outputSpy = vi.fn().mockResolvedValue({
        contentType: () => "image/avif",
        response: (opts?: { headers?: HeadersInit }) =>
          new Response(new Uint8Array([9, 8]), {
            status: 200,
            ...(opts?.headers !== undefined ? { headers: opts.headers } : {}),
          }),
      });

      const mockImages = {
        input: vi.fn(() => {
          const transformer = {
            transform: (t: unknown) => {
              transformSpy(t);
              return transformer;
            },
            output: outputSpy,
          };
          return transformer;
        }),
      } as unknown as ImagesBinding;

      const res = (await getMediaRoute({
        request: new Request(
          `https://albatross-society.com/api/media/${uploaded.asset.key}?w=640`,
          {
            headers: { Accept: "image/avif,image/webp,*/*" },
          },
        ),
        params: { key: uploaded.asset.key },
        context: { cloudflare: { env: { IMAGES: mockImages } } },
      } as unknown as APIEvent)) as Response;

      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("image/avif");
      expect(res.headers.get("Vary")).toBe("Accept");
      expect(res.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
      expect(transformSpy).toHaveBeenCalledWith({ width: 640, fit: "scale-down" });
      expect(outputSpy).toHaveBeenCalledWith({ format: "image/avif", quality: 82 });

      const variantEtag = res.headers.get("ETag");
      expect(variantEtag).toContain("-w640-q82-avif");

      const cached304 = (await getMediaRoute({
        request: new Request(
          `https://albatross-society.com/api/media/${uploaded.asset.key}?w=640`,
          {
            headers: { Accept: "image/avif,image/webp,*/*", "If-None-Match": variantEtag! },
          },
        ),
        params: { key: uploaded.asset.key },
        context: { cloudflare: { env: { IMAGES: mockImages } } },
      } as unknown as APIEvent)) as Response;
      expect(cached304.status).toBe(304);

      // When IMAGES throws, gracefully fall back to the original bytes.
      const failingImages = {
        input: vi.fn(() => ({
          transform: () => ({
            output: vi.fn().mockRejectedValue(new Error("transform failed")),
          }),
        })),
      } as unknown as ImagesBinding;

      const fallbackRes = (await getMediaRoute({
        request: new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}?w=640`),
        params: { key: uploaded.asset.key },
        context: { cloudflare: { env: { IMAGES: failingImages } } },
      } as unknown as APIEvent)) as Response;

      expect(fallbackRes.status).toBe(200);
      expect(fallbackRes.headers.get("Content-Type")).toBe("image/jpeg");
    });
  });
});
