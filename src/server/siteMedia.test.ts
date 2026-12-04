// @vitest-environment node

import type { APIEvent } from "filesystem-routing/api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SITE_MEDIA,
  SITE_MEDIA_SLOTS,
  isSafeImageUrl,
  isSiteMediaSlotId,
} from "../content/media.ts";
import type { AppDb } from "../db/client.ts";
import type { SiteMediaRow } from "../db/schema.ts";
import { GET as getPublicSiteMedia } from "../routes/api/site-media.ts";
import {
  getSiteMediaMap,
  listSiteMedia,
  resetInMemorySiteMediaStore,
  resetSiteMediaSlot,
  upsertSiteMediaSlot,
  validateSiteMediaInput,
} from "./siteMedia.ts";

function createMockSiteMediaDb(options: {
  selectRows?: readonly SiteMediaRow[];
  upsertReturning?: readonly SiteMediaRow[];
}): AppDb {
  const select = vi.fn(() => ({
    from: vi.fn(() => Promise.resolve(options.selectRows ?? [])),
  }));

  const insert = vi.fn(() => {
    const chain = {
      values: vi.fn(() => chain),
      onConflictDoUpdate: vi.fn(() => chain),
      returning: vi.fn(() => Promise.resolve(options.upsertReturning ?? [])),
    };
    return chain;
  });

  const del = vi.fn(() => ({
    where: vi.fn(() => Promise.resolve()),
  }));

  return {
    select,
    insert,
    delete: del,
  } as unknown as AppDb;
}

describe("src/server/siteMedia", () => {
  beforeEach(() => {
    resetInMemorySiteMediaStore();
  });

  describe("slot registry and URL safety", () => {
    it("defines all 11 expected site-wide media slots", () => {
      expect(SITE_MEDIA_SLOTS).toHaveLength(11);
      expect(isSiteMediaSlotId("home.hero")).toBe(true);
      expect(isSiteMediaSlotId("experiences.hospitality")).toBe(true);
      expect(isSiteMediaSlotId("about.editorial")).toBe(true);
      expect(isSiteMediaSlotId("unknown.slot")).toBe(false);
      expect(DEFAULT_SITE_MEDIA["home.hero"].url).toBe("/images/hero-iberia-golf.webp");
    });

    it("allows safe relative /images/, /api/media/, and https:// URLs and rejects unsafe schemes", () => {
      expect(isSafeImageUrl("/images/hero-iberia-golf.webp")).toBe(true);
      expect(isSafeImageUrl("/api/media/fairway-123.webp")).toBe(true);
      expect(isSafeImageUrl("https://cdn.albatross-society.org/hero.webp")).toBe(true);

      expect(isSafeImageUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeImageUrl("data:image/png;base64,AAAA")).toBe(false);
      expect(isSafeImageUrl("http://example.com/photo.jpg")).toBe(false);
      expect(isSafeImageUrl("//evil.example/photo.jpg")).toBe(false);
      expect(isSafeImageUrl("/images/../secret.webp")).toBe(false);
      expect(isSafeImageUrl("/other/path.webp")).toBe(false);
      expect(isSafeImageUrl("")).toBe(false);
    });
  });

  describe("validateSiteMediaInput", () => {
    it("accepts valid imageUrl with optional imageKey and localized alt", () => {
      const result = validateSiteMediaInput({
        imageUrl: "  /api/media/hero-abc123.webp  ",
        imageKey: "hero-abc123.webp",
        alt: {
          en: "Coastal fairway at sunrise",
          "zh-Hans": "日出时的海岸球道",
          "zh-Hant": "日出時的海岸球道",
        },
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data).toEqual({
          imageUrl: "/api/media/hero-abc123.webp",
          imageKey: "hero-abc123.webp",
          alt: {
            en: "Coastal fairway at sunrise",
            "zh-Hans": "日出时的海岸球道",
            "zh-Hant": "日出時的海岸球道",
          },
        });
      }
    });

    it("rejects unsafe URLs, invalid keys, and malformed alt objects", () => {
      expect(validateSiteMediaInput(null).ok).toBe(false);
      expect(validateSiteMediaInput({ imageUrl: "javascript:alert(1)" }).ok).toBe(false);
      expect(
        validateSiteMediaInput({
          imageUrl: "/api/media/hero.webp",
          imageKey: "../bad.webp",
        }).ok,
      ).toBe(false);
      expect(
        validateSiteMediaInput({
          imageUrl: "/api/media/hero.webp",
          alt: { en: "Missing zh" },
        }).ok,
      ).toBe(false);
    });
  });

  describe("in-memory fallback and DB operations", () => {
    it("merges defaults, customizes a slot, and resets it back to default in memory", async () => {
      const initialMap = await getSiteMediaMap(undefined);
      expect(initialMap["home.hero"]).toEqual(DEFAULT_SITE_MEDIA["home.hero"]);

      const updated = await upsertSiteMediaSlot(undefined, "home.hero", {
        imageUrl: "/api/media/custom-hero.webp",
        imageKey: "custom-hero.webp",
        alt: { en: "Custom", "zh-Hans": "自定义", "zh-Hant": "自訂" },
      });
      expect(updated.isCustomized).toBe(true);
      expect(updated.image.url).toBe("/api/media/custom-hero.webp");
      expect(updated.image.srcSet).toBeUndefined();

      const customMap = await getSiteMediaMap(undefined);
      expect(customMap["home.hero"].url).toBe("/api/media/custom-hero.webp");

      const listed = await listSiteMedia(undefined);
      expect(listed.find((entry) => entry.slot === "home.hero")?.isCustomized).toBe(true);

      const reset = await resetSiteMediaSlot(undefined, "home.hero");
      expect(reset.isCustomized).toBe(false);
      expect(reset.image).toEqual(DEFAULT_SITE_MEDIA["home.hero"]);
    });

    it("reads, upserts, and resets slots using AppDb", async () => {
      const now = new Date("2026-06-01T12:00:00.000Z");
      const row: SiteMediaRow = {
        slot: "about.editorial",
        imageUrl: "/api/media/about-123.webp",
        imageKey: "about-123.webp",
        alt: null,
        updatedAt: now,
      };
      const db = createMockSiteMediaDb({
        selectRows: [row],
        upsertReturning: [row],
      });

      const slots = await listSiteMedia(db);
      const aboutSlot = slots.find((entry) => entry.slot === "about.editorial");
      expect(aboutSlot?.isCustomized).toBe(true);
      expect(aboutSlot?.image.url).toBe("/api/media/about-123.webp");
      expect(aboutSlot?.updatedAt).toBe("2026-06-01T12:00:00.000Z");

      const upserted = await upsertSiteMediaSlot(db, "about.editorial", {
        imageUrl: "/api/media/about-123.webp",
        imageKey: "about-123.webp",
        alt: null,
      });
      expect(upserted.isCustomized).toBe(true);

      const reset = await resetSiteMediaSlot(db, "about.editorial");
      expect(reset.isCustomized).toBe(false);
      expect(reset.image).toEqual(DEFAULT_SITE_MEDIA["about.editorial"]);
    });
  });

  describe("GET /api/site-media", () => {
    it("returns 200 with merged site media slots and public cache header", async () => {
      const response = (await getPublicSiteMedia({
        request: new Request("https://albatross-society.org/api/site-media"),
      } as APIEvent)) as Response;

      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("public, max-age=60");
      const body = (await response.json()) as { slots: Record<string, { url: string }> };
      expect(body.slots["home.hero"]?.url).toBe("/images/hero-iberia-golf.webp");
    });
  });
});
