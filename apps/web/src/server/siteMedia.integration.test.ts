import type { APIEvent } from "./api/types.ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SITE_MEDIA } from "../content/media.ts";
import type { AppDb } from "../db/client.ts";
import type { SiteMediaRow } from "../db/schema.ts";
import { GET as getPublicSiteMedia } from "./api/routes/site-media.ts";
import {
  listSiteMedia,
  resetInMemorySiteMediaStore,
  resetSiteMediaSlot,
  upsertSiteMediaSlot,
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

  describe("in-memory fallback and DB operations", () => {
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
        request: new Request("https://albatross-society.com/api/site-media"),
      } as APIEvent)) as Response;

      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("public, max-age=60");
      const body = (await response.json()) as { slots: Record<string, { url: string }> };
      expect(body.slots["home.hero"]?.url).toBe("/images/hero-iberia-golf.webp");
    });
  });
});
