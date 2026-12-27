import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_MEDIA_FILE_SIZE,
  buildTransformedEtag,
  deleteMedia,
  getMediaObject,
  isValidMediaKey,
  listMedia,
  parseImageTransformParams,
  resetInMemoryMediaStore,
  uploadMedia,
} from "./media.ts";

describe("src/server/media", () => {
  beforeEach(() => {
    resetInMemoryMediaStore();
  });

  describe("isValidMediaKey", () => {
    it("accepts valid lowercase keys with allowed image extensions", () => {
      expect(isValidMediaKey("hero-photo-1234.webp")).toBe(true);
      expect(isValidMediaKey("a.jpg")).toBe(true);
      expect(isValidMediaKey("course_01.jpeg")).toBe(true);
      expect(isValidMediaKey("clubhouse-2026.png")).toBe(true);
      expect(isValidMediaKey("sunset.avif")).toBe(true);
    });

    it("rejects traversal, slashes, uppercase, SVG, and malformed keys", () => {
      expect(isValidMediaKey("../secret.webp")).toBe(false);
      expect(isValidMediaKey("a..b.webp")).toBe(false);
      expect(isValidMediaKey("dir/file.webp")).toBe(false);
      expect(isValidMediaKey("dir\\file.webp")).toBe(false);
      expect(isValidMediaKey("Hero.webp")).toBe(false);
      expect(isValidMediaKey("vector.svg")).toBe(false);
      expect(isValidMediaKey("-leading.webp")).toBe(false);
      expect(isValidMediaKey("")).toBe(false);
    });
  });

  describe("validation and in-memory fallback", () => {
    it("uploads, lists, reads, and deletes media in memory when bucket is undefined", async () => {
      const file = new File([new Uint8Array([1, 2, 3, 4])], "Fairway Sunrise.WEBP", {
        type: "image/webp",
      });

      const uploaded = await uploadMedia(undefined, file, {
        now: new Date("2026-06-01T10:00:00.000Z"),
      });
      expect(uploaded.ok).toBe(true);
      if (!uploaded.ok) return;

      expect(isValidMediaKey(uploaded.asset.key)).toBe(true);
      expect(uploaded.asset.url).toBe(`/api/media/${uploaded.asset.key}`);
      expect(uploaded.asset.contentType).toBe("image/webp");
      expect(uploaded.asset.size).toBe(4);
      expect(uploaded.asset.originalName).toBe("Fairway Sunrise.WEBP");

      const listed = await listMedia(undefined);
      expect(listed).toHaveLength(1);
      expect(listed[0]?.key).toBe(uploaded.asset.key);

      const obj = await getMediaObject(undefined, uploaded.asset.key);
      expect(obj).toBeDefined();
      expect(obj?.contentType).toBe("image/webp");
      expect(obj?.size).toBe(4);

      expect(await deleteMedia(undefined, uploaded.asset.key)).toBe(true);
      expect(await deleteMedia(undefined, uploaded.asset.key)).toBe(false);
      expect(await getMediaObject(undefined, uploaded.asset.key)).toBeUndefined();
    });

    it("rejects SVG, unsupported MIME types, empty files, and files over 10 MB", async () => {
      const svgFile = new File(["<svg></svg>"], "xss.svg", { type: "image/svg+xml" });
      const svgResult = await uploadMedia(undefined, svgFile);
      expect(svgResult.ok).toBe(false);
      if (!svgResult.ok) expect(svgResult.status).toBe(400);

      const textFile = new File(["hello"], "note.txt", { type: "text/plain" });
      const textResult = await uploadMedia(undefined, textFile);
      expect(textResult.ok).toBe(false);
      if (!textResult.ok) expect(textResult.status).toBe(400);

      const emptyFile = new File([], "empty.png", { type: "image/png" });
      const emptyResult = await uploadMedia(undefined, emptyFile);
      expect(emptyResult.ok).toBe(false);
      if (!emptyResult.ok) expect(emptyResult.status).toBe(400);

      const oversizedBlob = {
        type: "image/jpeg",
        size: MAX_MEDIA_FILE_SIZE + 1,
        arrayBuffer: async () => new ArrayBuffer(0),
      } as unknown as Blob;
      const oversizedResult = await uploadMedia(undefined, oversizedBlob);
      expect(oversizedResult.ok).toBe(false);
      if (!oversizedResult.ok) expect(oversizedResult.status).toBe(413);
    });
  });

  describe("GET /api/media/[key]", () => {
    it("parses and snaps width, clamps quality, and negotiates AVIF/WebP/JPEG from Accept", () => {
      expect(
        parseImageTransformParams(
          new URL("https://albatross-society.com/api/media/photo.webp"),
          "image/avif,image/webp,*/*",
        ),
      ).toBeNull();

      expect(
        parseImageTransformParams(
          new URL("https://albatross-society.com/api/media/photo.webp?w=700"),
          "image/avif,image/webp,*/*",
        ),
      ).toEqual({
        width: 640,
        quality: 82,
        format: "image/avif",
        negotiatedFormat: true,
      });

      expect(
        parseImageTransformParams(
          new URL("https://albatross-society.com/api/media/photo.webp?w=5000&q=10&f=webp"),
          "image/avif,*/*",
        ),
      ).toEqual({
        width: 1920,
        quality: 60,
        format: "image/webp",
        negotiatedFormat: false,
      });

      expect(
        parseImageTransformParams(
          new URL("https://albatross-society.com/api/media/photo.webp?w=960&q=99"),
          "text/html,*/*",
        ),
      ).toEqual({
        width: 960,
        quality: 90,
        format: "image/jpeg",
        negotiatedFormat: true,
      });

      expect(
        buildTransformedEtag('"abc123"', {
          width: 640,
          quality: 82,
          format: "image/avif",
          negotiatedFormat: true,
        }),
      ).toBe('"abc123-w640-q82-avif"');
    });
  });
});
