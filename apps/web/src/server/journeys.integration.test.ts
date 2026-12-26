import type { APIEvent } from "./api/types.ts";
import { describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys/index.ts";
import type { AppDb } from "../db/client.ts";
import type { JourneyRow } from "../db/schema.ts";
import { GET } from "./api/routes/journeys.ts";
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
        request: new Request("https://albatross-society.com/api/journeys"),
      };
      const response = (await GET(event)) as Response;
      expect(response.status).toBe(200);

      const body = (await response.json()) as { journeys: readonly { slug: string }[] };
      expect(body.journeys.map((j) => j.slug)).toEqual(["across-iberia"]);
    });
  });
});
