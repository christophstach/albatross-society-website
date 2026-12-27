import { PublicJourneysResponseSchema } from "@albatross/contracts/schemas";
import * as Effect from "effect/Effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "@albatross/web/content/journeys";
import { handleApi } from "./api/router.ts";
import { StorageUnavailableError } from "./errors.ts";
import {
  createJourney,
  deleteJourney,
  getJourneyRecordBySlug,
  getPublicJourneyBySlug,
  JourneyRepository,
  JourneyRepositoryLive,
  listAllJourneys,
  listPublicJourneys,
  listPublishedJourneySlugsFromDb,
  updateJourney,
  type JourneyInput,
} from "./journeys.ts";
import { readJson } from "./response.mock.ts";
import { createTestDb } from "./sqlite-d1.mock.ts";
import { readRecords, unreadableRow } from "./log.mock.ts";

const input: JourneyInput = { ...ACROSS_IBERIA_JOURNEY, slug: "douro-valley", sortOrder: 1 };

describe("src/server/journeys", () => {
  describe("repository functions with DB", () => {
    let database: ReturnType<typeof createTestDb>;
    beforeEach(() => {
      database = createTestDb();
    });
    afterEach(() => {
      database.sqlite.close();
      vi.restoreAllMocks();
    });

    it("seeds an empty database and reads the same journey through every query", async () => {
      const { db } = database;
      const timestamp: unknown = expect.stringMatching(/Z$/);

      expect(await listPublicJourneys(db)).toEqual([ACROSS_IBERIA_JOURNEY]);
      expect(await getPublicJourneyBySlug("across-iberia", db)).toEqual(ACROSS_IBERIA_JOURNEY);
      expect(await listPublishedJourneySlugsFromDb(db)).toEqual(["across-iberia"]);
      expect(await listAllJourneys(db)).toEqual([
        {
          ...ACROSS_IBERIA_JOURNEY,
          id: "across-iberia",
          sortOrder: 0,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
      ]);
    });

    it("creates, updates, and deletes journeys", async () => {
      const { db } = database;
      const coverImage = { url: "/api/media/douro.webp", key: "douro.webp" };

      const created = await createJourney(db, { ...input, coverImage });
      expect(created).toMatchObject({ ...input, coverImage });
      expect(await getJourneyRecordBySlug(db, input.slug)).toEqual(created);

      const updated = await updateJourney(db, input.slug, { ...input, sortOrder: 2 });
      expect(updated).toMatchObject({ id: created.id, sortOrder: 2 });
      expect(updated).not.toHaveProperty("coverImage");
      expect(await updateJourney(db, "missing", input)).toBeUndefined();

      expect(await deleteJourney(db, input.slug)).toBe(true);
      expect(await deleteJourney(db, input.slug)).toBe(false);
    });

    it("keeps public pages available when stored rows cannot be read", async () => {
      const { db, sqlite, DB } = database;
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      await listPublicJourneys(db);
      const { id } = await createJourney(db, input);
      await createJourney(db, { ...input, slug: "sintra-coast", sortOrder: 2 });
      sqlite.exec(`UPDATE journeys SET title = '{"en":"private' WHERE slug <> 'sintra-coast'`);

      const journeys = await listPublicJourneys(db);
      // The built-in copy replaces its own row. A row without one is left out.
      expect(journeys.map(({ slug }) => slug)).toEqual(["across-iberia", "sintra-coast"]);
      expect(journeys[0]).toEqual(ACROSS_IBERIA_JOURNEY);
      expect(await getPublicJourneyBySlug(input.slug, db)).toBeUndefined();

      await expect(listAllJourneys(db)).rejects.toBeInstanceOf(StorageUnavailableError);
      await expect(getJourneyRecordBySlug(db, input.slug)).rejects.toBeInstanceOf(
        StorageUnavailableError,
      );
      const failure = await JourneyRepository.pipe(
        Effect.flatMap((repository) => repository.getBySlug(input.slug)),
        Effect.provide(JourneyRepositoryLive(db)),
        Effect.flip,
        Effect.runPromise,
      );
      expect(failure).toBeInstanceOf(StorageUnavailableError);

      expect(readRecords(log.mock.calls)).toContainEqual(unreadableRow("journeys", id));
      expect(JSON.stringify(log.mock.calls)).not.toContain("private");

      const response = await handleApi(new Request("https://example.com/api/journeys"), { DB });
      expect(response.status).toBe(200);
    });
  });

  describe("GET /api/journeys", () => {
    it("returns 200 with static journeys when no D1 binding is present", async () => {
      const response = await handleApi(
        new Request("https://albatross-society.com/api/journeys"),
        {},
      );
      expect(response.status).toBe(200);

      const body = await readJson(response, PublicJourneysResponseSchema);
      expect(body.journeys.map((j) => j.slug)).toEqual(["across-iberia"]);
    });
  });
});
