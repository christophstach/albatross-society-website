import { PublicSiteMediaResponseSchema } from "@albatross/contracts/schemas";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SITE_MEDIA } from "@albatross/web/content/media";
import { handleApi } from "./api/router.ts";
import { StorageUnavailableError } from "./errors.ts";
import {
  getSiteMediaMap,
  listSiteMedia,
  resetInMemorySiteMediaStore,
  resetSiteMediaSlot,
  upsertSiteMediaSlot,
} from "./siteMedia.ts";
import { readJson } from "./response.mock.ts";
import { createTestDb } from "./sqlite-d1.mock.ts";
import { readRecords, unreadableRow } from "./log.mock.ts";

describe("src/server/siteMedia", () => {
  beforeEach(() => {
    resetInMemorySiteMediaStore();
  });

  describe("repository functions with DB", () => {
    const slot = "about.editorial";
    const input = {
      imageUrl: "/api/media/about-123.webp",
      imageKey: "about-123.webp",
      alt: { en: "Courtyard", "zh-Hans": "庭院", "zh-Hant": "庭院" },
    };
    const image = { url: input.imageUrl, key: input.imageKey, alt: input.alt };
    let database: ReturnType<typeof createTestDb>;
    beforeEach(() => {
      database = createTestDb();
    });
    afterEach(() => {
      database.sqlite.close();
      vi.restoreAllMocks();
    });

    it("upserts, reads, and resets slots", async () => {
      const { db } = database;
      const saved = await upsertSiteMediaSlot(db, slot, input);
      expect(saved).toMatchObject({ isCustomized: true, image });
      expect((await listSiteMedia(db)).find((entry) => entry.slot === slot)).toEqual(saved);
      expect((await getSiteMediaMap(db))[slot]).toEqual(image);

      const plain = await upsertSiteMediaSlot(db, slot, { imageUrl: input.imageUrl });
      expect(plain.image).toEqual({ url: input.imageUrl });

      const reset = await resetSiteMediaSlot(db, slot);
      expect(reset).toMatchObject({ isCustomized: false, image: DEFAULT_SITE_MEDIA[slot] });
      expect((await getSiteMediaMap(db))[slot]).toEqual(DEFAULT_SITE_MEDIA[slot]);
    });

    it("shows the default image publicly and fails for admins when a row cannot be read", async () => {
      const { db, sqlite } = database;
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      await upsertSiteMediaSlot(db, slot, input);
      sqlite.exec(`UPDATE site_media SET alt = '{"en":"private"}'`);

      expect((await getSiteMediaMap(db))[slot]).toEqual(DEFAULT_SITE_MEDIA[slot]);
      await expect(listSiteMedia(db)).rejects.toBeInstanceOf(StorageUnavailableError);
      expect(readRecords(log.mock.calls)).toContainEqual(unreadableRow("site_media", slot));
      expect(JSON.stringify(log.mock.calls)).not.toContain("private");
    });
  });

  describe("GET /api/site-media", () => {
    it("returns 200 with merged site media slots and public cache header", async () => {
      const response = await handleApi(
        new Request("https://albatross-society.com/api/site-media"),
        {},
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("public, max-age=60");
      const body = await readJson(response, PublicSiteMediaResponseSchema);
      expect(body.slots["home.hero"].url).toBe("/images/hero-iberia-golf.webp");
    });
  });
});
