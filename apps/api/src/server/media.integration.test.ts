import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleApi } from "./api/router.ts";
import type { MediaBucket } from "./env.ts";
import {
  deleteMedia,
  getMediaObject,
  listMedia,
  resetInMemoryMediaStore,
  uploadMedia,
} from "./media.ts";

interface UploadOptions {
  readonly httpMetadata?: { contentType?: string; cacheControl?: string };
  readonly customMetadata?: Record<string, string>;
}

function createMockR2Bucket() {
  const store = new Map<
    string,
    UploadOptions & { readonly bytes: ArrayBuffer; readonly uploaded: Date; readonly etag: string }
  >();

  return {
    put: vi.fn(async (key: string, bytes: ArrayBuffer, options?: UploadOptions) => {
      store.set(key, {
        ...options,
        bytes,
        uploaded: new Date("2026-06-01T12:00:00.000Z"),
        etag: `etag-${key}`,
      });
    }),
    get: vi.fn(async (key: string) => {
      const entry = store.get(key);
      if (!entry) return null;
      const { bytes, ...object } = entry;
      return {
        ...object,
        key,
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array(bytes));
            controller.close();
          },
        }),
        size: bytes.byteLength,
        httpEtag: `"${entry.etag}"`,
      };
    }),
    head: vi.fn(async (key: string) => (store.has(key) ? { key } : null)),
    delete: vi.fn(async (key: string) => {
      store.delete(key);
    }),
    list: vi.fn(async () => ({
      objects: [...store].map(([key, { bytes, ...object }]) =>
        Object.assign(object, { key, size: bytes.byteLength }),
      ),
      truncated: false,
    })),
  } satisfies MediaBucket;
}

describe("src/server/media", () => {
  beforeEach(() => {
    resetInMemoryMediaStore();
  });

  describe("R2 bucket integration", () => {
    it("stores, lists, retrieves, and deletes objects through R2Bucket", async () => {
      const bucket = createMockR2Bucket();
      const file = new File([new Uint8Array([9, 8, 7])], "Course View.jpg", {
        type: "image/jpeg",
      });

      const uploaded = await uploadMedia(bucket, file);
      expect(uploaded.ok).toBe(true);
      if (!uploaded.ok) return;

      expect(bucket.put).toHaveBeenCalledTimes(1);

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
      const invalidRes = await handleApi(
        new Request("https://albatross-society.com/api/media/..%2Fevil.webp"),
        {},
      );
      expect(invalidRes.status).toBe(400);

      const missingRes = await handleApi(
        new Request("https://albatross-society.com/api/media/missing.webp"),
        {},
      );
      expect(missingRes.status).toBe(404);

      const file = new File([new Uint8Array([10, 20, 30])], "sample.png", { type: "image/png" });
      const uploaded = await uploadMedia(undefined, file);
      expect(uploaded.ok).toBe(true);
      if (!uploaded.ok) return;

      const okRes = await handleApi(
        new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}`),
        {},
      );
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get("Content-Type")).toBe("image/png");
      expect(okRes.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
      expect(okRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
      const etag = okRes.headers.get("ETag");
      expect(etag).toBeTruthy();

      const notModifiedRes = await handleApi(
        new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}`, {
          headers: { "If-None-Match": etag ?? "" },
        }),
        {},
      );
      expect(notModifiedRes.status).toBe(304);
    });

    it("lets middleware add headers to an edge cache hit without mutating the cached image", async () => {
      const cached = new Response(new Uint8Array([9, 8]), {
        headers: { "Content-Type": "image/avif", ETag: '"cached"', Vary: "Accept" },
      });
      vi.stubGlobal("caches", { default: { match: vi.fn().mockResolvedValue(cached) } });
      try {
        const response = await handleApi(
          new Request("https://albatross-society.com/api/media/photo.webp?w=640", {
            headers: { Accept: "image/avif" },
          }),
          { IMAGES: { input: vi.fn() } },
        );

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
      };

      const res = await handleApi(
        new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}?w=640`, {
          headers: { Accept: "image/avif,image/webp,*/*" },
        }),
        { IMAGES: mockImages },
      );

      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("image/avif");
      expect(res.headers.get("Vary")).toBe("Accept");
      expect(res.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
      expect(transformSpy).toHaveBeenCalledWith({ width: 640, fit: "scale-down" });
      expect(outputSpy).toHaveBeenCalledWith({ format: "image/avif", quality: 82 });

      const variantEtag = res.headers.get("ETag");
      expect(variantEtag).toContain("-w640-q82-avif");

      const cached304 = await handleApi(
        new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}?w=640`, {
          headers: { Accept: "image/avif,image/webp,*/*", "If-None-Match": variantEtag ?? "" },
        }),
        { IMAGES: mockImages },
      );
      expect(cached304.status).toBe(304);

      // When IMAGES throws, gracefully fall back to the original bytes.
      const failingImages = {
        input: vi.fn(() => ({
          transform: () => ({
            output: vi.fn().mockRejectedValue(new Error("transform failed")),
          }),
        })),
      };

      const fallbackRes = await handleApi(
        new Request(`https://albatross-society.com/api/media/${uploaded.asset.key}?w=640`),
        { IMAGES: failingImages },
      );

      expect(fallbackRes.status).toBe(200);
      expect(fallbackRes.headers.get("Content-Type")).toBe("image/jpeg");
    });
  });
});
