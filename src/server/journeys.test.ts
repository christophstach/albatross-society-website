// @vitest-environment node

import type { APIEvent } from "filesystem-routing/api";
import { describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY, JOURNEYS } from "../content/journeys/index.ts";
import type { AppDb } from "../db/client.ts";
import type { JourneyRow } from "../db/schema.ts";
import { GET } from "../routes/api/journeys.ts";
import {
  createJourney,
  deleteJourney,
  getJourneyRecordBySlug,
  getPublicJourneyBySlug,
  listAllJourneys,
  listPublicJourneys,
  listPublishedJourneySlugsFromDb,
  updateJourney,
  validateJourneyInput,
  type JourneyInput,
} from "./journeys.ts";

function buildValidJourneyInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...ACROSS_IBERIA_JOURNEY,
    sortOrder: 0,
    ...overrides,
  };
}

function buildJourneyRow(overrides: Partial<JourneyRow> = {}): JourneyRow {
  const now = new Date("2026-06-01T12:00:00.000Z");
  return {
    id: "journey-1",
    slug: ACROSS_IBERIA_JOURNEY.slug,
    status: ACROSS_IBERIA_JOURNEY.status,
    featured: ACROSS_IBERIA_JOURNEY.featured,
    sortOrder: 0,
    region: ACROSS_IBERIA_JOURNEY.region,
    duration: ACROSS_IBERIA_JOURNEY.duration,
    season: ACROSS_IBERIA_JOURNEY.season,
    groupSize: ACROSS_IBERIA_JOURNEY.groupSize,
    eyebrow: ACROSS_IBERIA_JOURNEY.eyebrow,
    title: ACROSS_IBERIA_JOURNEY.title,
    subtitle: ACROSS_IBERIA_JOURNEY.subtitle,
    summary: ACROSS_IBERIA_JOURNEY.summary,
    mapEyebrow: ACROSS_IBERIA_JOURNEY.mapEyebrow,
    mapHeading: ACROSS_IBERIA_JOURNEY.mapHeading,
    mapIntro: ACROSS_IBERIA_JOURNEY.mapIntro,
    metaTitle: ACROSS_IBERIA_JOURNEY.metaTitle,
    metaDescription: ACROSS_IBERIA_JOURNEY.metaDescription,
    touristTypes: ACROSS_IBERIA_JOURNEY.touristTypes,
    stops: ACROSS_IBERIA_JOURNEY.stops,
    inclusions: ACROSS_IBERIA_JOURNEY.inclusions,
    map: ACROSS_IBERIA_JOURNEY.map,
    coverImage: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createMockJourneyDb(options: {
  seedExisting?: readonly { id: string }[];
  selectRows?: readonly unknown[];
  insertReturning?: readonly JourneyRow[];
  updateReturning?: readonly JourneyRow[];
  deleteReturning?: readonly { id: string }[];
}): AppDb {
  let selectCallCount = 0;

  const select = vi.fn(() => {
    selectCallCount += 1;
    const isSeedCheck = selectCallCount === 1 && options.seedExisting !== undefined;
    const rows = isSeedCheck ? options.seedExisting : (options.selectRows ?? []);

    const terminal = Promise.resolve(rows);
    const chain = {
      from: vi.fn(() => chain),
      where: vi.fn(() => chain),
      orderBy: vi.fn(() => terminal),
      limit: vi.fn(() => terminal),
    };
    return chain;
  });

  const insert = vi.fn(() => {
    const chain = {
      values: vi.fn(() => chain),
      onConflictDoNothing: vi.fn(() => Promise.resolve()),
      returning: vi.fn(() => Promise.resolve(options.insertReturning ?? [])),
    };
    return chain;
  });

  const update = vi.fn(() => {
    const chain = {
      set: vi.fn(() => chain),
      where: vi.fn(() => chain),
      returning: vi.fn(() => Promise.resolve(options.updateReturning ?? [])),
    };
    return chain;
  });

  const del = vi.fn(() => {
    const chain = {
      where: vi.fn(() => chain),
      returning: vi.fn(() => Promise.resolve(options.deleteReturning ?? [])),
    };
    return chain;
  });

  return {
    select,
    insert,
    update,
    delete: del,
  } as unknown as AppDb;
}

describe("src/server/journeys", () => {
  describe("validateJourneyInput", () => {
    it("accepts a valid journey payload", () => {
      const result = validateJourneyInput(buildValidJourneyInput({ slug: "  scotland-links  " }));
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.slug).toBe("scotland-links");
        expect(result.data.sortOrder).toBe(0);
        expect(result.data.title.en).toBe("Across Iberia");
      }
    });

    it("rejects non-object payloads", () => {
      expect(validateJourneyInput(null).ok).toBe(false);
      expect(validateJourneyInput([]).ok).toBe(false);
      expect(validateJourneyInput("journey").ok).toBe(false);
    });

    it("rejects invalid slugs", () => {
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "a" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "a".repeat(81) })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "Across-Iberia" })).ok).toBe(
        false,
      );
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "across--iberia" })).ok).toBe(
        false,
      );
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "-leading" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ slug: 123 })).ok).toBe(false);
    });

    it("rejects invalid status, featured, and sortOrder values", () => {
      expect(validateJourneyInput(buildValidJourneyInput({ status: "archived" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ featured: "true" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ sortOrder: 1.5 })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ sortOrder: Number.NaN })).ok).toBe(
        false,
      );
      expect(
        validateJourneyInput(buildValidJourneyInput({ sortOrder: Number.POSITIVE_INFINITY })).ok,
      ).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ sortOrder: "0" })).ok).toBe(false);
    });

    it("requires non-empty title in all three locales", () => {
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            title: { en: "   ", "zh-Hans": "标题", "zh-Hant": "標題" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            title: { en: "Title", "zh-Hans": "", "zh-Hant": "標題" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            title: { en: "Title", "zh-Hans": "标题", "zh-Hant": "  " },
          }),
        ).ok,
      ).toBe(false);
    });

    it("allows draft journeys when at least one locale has a non-empty title", () => {
      const enOnly = validateJourneyInput(
        buildValidJourneyInput({
          status: "draft",
          title: { en: "Draft Title", "zh-Hans": "", "zh-Hant": "   " },
        }),
      );
      expect(enOnly.ok).toBe(true);
      if (enOnly.ok) {
        expect(enOnly.data.title).toEqual({ en: "Draft Title", "zh-Hans": "", "zh-Hant": "" });
      }

      const zhHansOnly = validateJourneyInput(
        buildValidJourneyInput({
          status: "draft",
          title: { en: "  ", "zh-Hans": "草稿标题", "zh-Hant": "" },
        }),
      );
      expect(zhHansOnly.ok).toBe(true);
      if (zhHansOnly.ok) {
        expect(zhHansOnly.data.title).toEqual({ en: "", "zh-Hans": "草稿标题", "zh-Hant": "" });
      }
    });

    it("rejects draft journeys when all three title locales are empty or whitespace", () => {
      const result = validateJourneyInput(
        buildValidJourneyInput({
          status: "draft",
          title: { en: "   ", "zh-Hans": "", "zh-Hant": "\t" },
        }),
      );
      expect(result).toEqual({
        ok: false,
        error: "title must be non-empty in at least one locale (en, zh-Hans, or zh-Hant).",
      });
    });

    it("requires non-empty title in all three locales for coming-soon journeys", () => {
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            status: "coming-soon",
            title: { en: "Coming Soon", "zh-Hans": "", "zh-Hant": "即將推出" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            status: "coming-soon",
            title: { en: "Coming Soon", "zh-Hans": "即将推出", "zh-Hant": "  " },
          }),
        ).ok,
      ).toBe(false);
    });

    it("rejects malformed localized text, touristTypes, stops, inclusions, and map fields", () => {
      expect(validateJourneyInput(buildValidJourneyInput({ region: { en: "Spain" } })).ok).toBe(
        false,
      );
      expect(
        validateJourneyInput(buildValidJourneyInput({ touristTypes: ["Golfers", 42] })).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            stops: [{ ...ACROSS_IBERIA_JOURNEY.stops[0], id: "  " }],
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            inclusions: [{ ...ACROSS_IBERIA_JOURNEY.inclusions[0], id: "" }],
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            map: { ...ACROSS_IBERIA_JOURNEY.map, routeLength: -1 },
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            map: {
              ...ACROSS_IBERIA_JOURNEY.map,
              stops: [{ ...ACROSS_IBERIA_JOURNEY.map.stops[0], labelAnchor: "center" }],
            },
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            map: {
              ...ACROSS_IBERIA_JOURNEY.map,
              coordinateLabels: [{ x: 10, y: 20, text: "42°N", anchor: "invalid" }],
            },
          }),
        ).ok,
      ).toBe(false);
    });

    it("accepts valid coverImage and stop image fields and rejects unsafe URLs", () => {
      const valid = validateJourneyInput(
        buildValidJourneyInput({
          coverImage: {
            url: "/api/media/iberia-cover.webp",
            key: "iberia-cover.webp",
            alt: { en: "Iberia coast", "zh-Hans": "伊比利亚海岸", "zh-Hant": "伊比利亞海岸" },
          },
          stops: ACROSS_IBERIA_JOURNEY.stops.map((stop, idx) =>
            idx === 0
              ? {
                  ...stop,
                  image: {
                    url: "https://cdn.albatross-society.org/stop-1.webp",
                  },
                }
              : stop,
          ),
        }),
      );
      expect(valid.ok).toBe(true);
      if (valid.ok) {
        expect(valid.data.coverImage?.url).toBe("/api/media/iberia-cover.webp");
        expect(valid.data.stops[0]?.image?.url).toBe(
          "https://cdn.albatross-society.org/stop-1.webp",
        );
      }

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            coverImage: { url: "javascript:alert(1)" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            stops: [
              {
                ...ACROSS_IBERIA_JOURNEY.stops[0],
                image: { url: "data:image/png;base64,AAAA" },
              },
            ],
          }),
        ).ok,
      ).toBe(false);
    });
  });

  describe("static fallbacks without DB", () => {
    it("returns static journeys when db is undefined", async () => {
      const publicJourneys = await listPublicJourneys();
      expect(publicJourneys).toEqual(JOURNEYS);

      const iberia = await getPublicJourneyBySlug("across-iberia");
      expect(iberia?.slug).toBe("across-iberia");

      const missing = await getPublicJourneyBySlug("does-not-exist");
      expect(missing).toBeUndefined();

      const slugs = await listPublishedJourneySlugsFromDb();
      expect(slugs).toEqual(["across-iberia"]);
    });
  });

  describe("repository functions with DB", () => {
    it("queries public journeys, by slug, slugs, and all journeys from DB", async () => {
      const row = buildJourneyRow();
      const dbPublic = createMockJourneyDb({
        seedExisting: [{ id: row.id }],
        selectRows: [row],
      });
      const publicResult = await listPublicJourneys(dbPublic);
      expect(publicResult).toHaveLength(1);
      expect(publicResult[0]?.slug).toBe("across-iberia");

      const dbBySlug = createMockJourneyDb({
        seedExisting: [{ id: row.id }],
        selectRows: [row],
      });
      const bySlug = await getPublicJourneyBySlug("across-iberia", dbBySlug);
      expect(bySlug?.slug).toBe("across-iberia");

      const dbSlugs = createMockJourneyDb({
        seedExisting: [{ id: row.id }],
        selectRows: [{ slug: "across-iberia" }],
      });
      const slugs = await listPublishedJourneySlugsFromDb(dbSlugs);
      expect(slugs).toEqual(["across-iberia"]);

      const dbAll = createMockJourneyDb({
        seedExisting: [{ id: row.id }],
        selectRows: [row],
      });
      const all = await listAllJourneys(dbAll);
      expect(all[0]?.id).toBe("journey-1");
      expect(all[0]?.createdAt).toBe("2026-06-01T12:00:00.000Z");

      const dbRecord = createMockJourneyDb({
        seedExisting: [{ id: row.id }],
        selectRows: [row],
      });
      const record = await getJourneyRecordBySlug(dbRecord, "across-iberia");
      expect(record?.sortOrder).toBe(0);
    });

    it("creates, updates, and deletes journeys in DB", async () => {
      const validated = validateJourneyInput(buildValidJourneyInput());
      expect(validated.ok).toBe(true);
      const input = (validated as { ok: true; data: JourneyInput }).data;

      const createdRow = buildJourneyRow({ id: "created-id" });
      const dbCreate = createMockJourneyDb({ insertReturning: [createdRow] });
      const created = await createJourney(dbCreate, input);
      expect(created.id).toBe("created-id");

      const updatedRow = buildJourneyRow({ id: "created-id", sortOrder: 2 });
      const dbUpdate = createMockJourneyDb({ updateReturning: [updatedRow] });
      const updated = await updateJourney(dbUpdate, "across-iberia", { ...input, sortOrder: 2 });
      expect(updated?.sortOrder).toBe(2);

      const dbMissingUpdate = createMockJourneyDb({ updateReturning: [] });
      expect(await updateJourney(dbMissingUpdate, "missing", input)).toBeUndefined();

      const dbDelete = createMockJourneyDb({ deleteReturning: [{ id: "created-id" }] });
      expect(await deleteJourney(dbDelete, "across-iberia")).toBe(true);

      const dbDeleteMissing = createMockJourneyDb({ deleteReturning: [] });
      expect(await deleteJourney(dbDeleteMissing, "missing")).toBe(false);
    });
  });

  describe("GET /api/journeys", () => {
    it("returns 200 with static journeys when no D1 binding is present", async () => {
      const event: APIEvent = {
        request: new Request("https://albatross-society.org/api/journeys"),
      };
      const response = (await GET(event)) as Response;
      expect(response.status).toBe(200);

      const body = (await response.json()) as { journeys: readonly { slug: string }[] };
      expect(body.journeys.map((j) => j.slug)).toEqual(["across-iberia"]);
    });
  });
});
