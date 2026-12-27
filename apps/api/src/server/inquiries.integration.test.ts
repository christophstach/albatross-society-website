import { observe } from "@albatross/observability";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { handleApi } from "./api/router.ts";
import { StorageUnavailableError } from "./errors.ts";
import {
  createInquiry,
  deleteInquiry,
  listInquiries,
  updateInquiry,
  type CreateInquiryInput,
} from "./inquiries.ts";
import { RATE_LIMITS } from "./rate-limits.ts";
import { createTestDb } from "./sqlite-d1.mock.ts";
import { readRecords, unreadableRow } from "./log.mock.ts";

describe("src/server/inquiries", () => {
  describe("repository functions with DB", () => {
    const input: CreateInquiryInput = {
      name: "Jane Golfer",
      email: "jane@example.com",
      journeySlug: "across-iberia",
      groupSize: "4 golfers",
      preferredSeason: "Autumn 2026",
      message: "Interested in the Iberian itinerary.",
      locale: "zh-Hant",
    };
    let database: ReturnType<typeof createTestDb>;
    beforeEach(() => {
      database = createTestDb();
    });
    afterEach(() => {
      database.sqlite.close();
      vi.restoreAllMocks();
    });

    it("creates, lists, updates, and deletes inquiries", async () => {
      const { db } = database;
      const created = await createInquiry(db, input);
      expect(created).toMatchObject({ ...input, status: "new", adminNotes: "" });
      const listed = {
        ...created,
        notification: { state: "pending", attempts: 0, lastError: null },
      };
      expect(await listInquiries(db)).toEqual([listed]);
      expect(await listInquiries(db, "new")).toEqual([listed]);
      expect(await listInquiries(db, "archived")).toEqual([]);

      const changes = { status: "contacted", adminNotes: "Followed up" } as const;
      expect(await updateInquiry(db, created.id, changes)).toMatchObject({ ...input, ...changes });
      expect(await updateInquiry(db, "missing", { status: "archived" })).toBeUndefined();

      expect(await deleteInquiry(db, created.id)).toBe(true);
      expect(await deleteInquiry(db, created.id)).toBe(false);
    });

    it("lists an inquiry with an unreadable job as unconfirmed", async () => {
      const { db, sqlite } = database;
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const { id } = await createInquiry(db, input);
      sqlite.exec("UPDATE inquiry_notifications SET state = 'lost'");
      expect(await listInquiries(db)).toMatchObject([
        { id, notification: { state: "uncertain", attempts: 0, lastError: "UNREADABLE_JOB" } },
      ]);
      expect(readRecords(log.mock.calls)).toEqual([unreadableRow("inquiry_notifications", id)]);
    });

    it("falls back to the default locale and reports an unreadable row without its contents", async () => {
      const { db, sqlite } = database;
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const { id } = await createInquiry(db, input);

      sqlite.exec("UPDATE inquiries SET locale = 'fr'");
      expect((await listInquiries(db))[0]?.locale).toBe("en");

      sqlite.exec("UPDATE inquiries SET status = 'lost'");
      await expect(listInquiries(db)).rejects.toBeInstanceOf(StorageUnavailableError);
      expect(readRecords(log.mock.calls)).toEqual([unreadableRow("inquiries", id)]);
    });
  });

  describe("POST /api/inquiries", () => {
    const origin = "https://albatross-society.com";
    const admitted = {
      BETTER_AUTH_URL: origin,
      VITE_DEPLOY_STAGE: "dev",
      [RATE_LIMITS.inquiry.binding]: { limit: async () => ({ success: true }) },
    };
    const inquiryRequest = (body: string) =>
      new Request(origin + "/api/inquiries", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body,
      });

    it("returns 400 on invalid JSON body", async () => {
      const response = await handleApi(inquiryRequest("{bad-json"), admitted);
      expect(response.status).toBe(400);
    });

    it("returns 400 on validation errors", async () => {
      const response = await handleApi(
        inquiryRequest(
          JSON.stringify({ name: "Jane", email: "not-valid", website: "", elapsedMs: 3000 }),
        ),
        admitted,
      );
      expect(response.status).toBe(400);
      const error: unknown = expect.stringContaining("email");
      expect(await response.json()).toEqual({ error });
    });

    it("returns 503 when D1 binding is unavailable", async () => {
      const response = await handleApi(
        inquiryRequest(
          JSON.stringify({
            name: "Jane Golfer",
            email: "jane@example.com",
            website: "",
            elapsedMs: 3000,
          }),
        ),
        admitted,
      );
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: "Database unavailable" });
    });

    describe("with a database", () => {
      let database: ReturnType<typeof createTestDb>;
      let log: MockInstance<typeof console.error>;
      const send = vi.fn<() => Promise<unknown>>();
      const waitUntil = vi.fn<(task: Promise<unknown>) => void>();
      const submit = () =>
        observe({ kind: "request", service: "api", stage: "dev", operation: "createInquiry" }, () =>
          handleApi(
            inquiryRequest(
              JSON.stringify({
                name: "Jane Golfer",
                email: "jane@example.com",
                website: "",
                elapsedMs: 3000,
              }),
            ),
            { ...admitted, DB: database.DB, INQUIRY_EMAIL: { send } },
            waitUntil,
          ),
        );
      const count = (table: string) =>
        database.sqlite.prepare(`SELECT * FROM ${table}`).all().length;

      beforeEach(() => {
        database = createTestDb();
        send.mockReset();
        waitUntil.mockReset();
        vi.spyOn(console, "log").mockImplementation(() => undefined);
        log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      });
      afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        database.sqlite.close();
      });

      it.each([
        ["is sent", async () => ({ messageId: "m" }), "sent"],
        [
          "fails",
          async () => {
            throw new Error("private provider details");
          },
          "uncertain",
        ],
        ["never answers", () => new Promise(() => {}), "uncertain"],
      ])("answers 201 before the mail %s", async (_name, answer, state) => {
        vi.useFakeTimers();
        send.mockImplementation(answer);
        const response = await submit();
        expect(response.status).toBe(201);
        const id = database.sqlite.prepare("SELECT id FROM inquiries").get()?.id;
        expect(await response.json()).toEqual({ ok: true, id });

        expect(waitUntil).toHaveBeenCalledOnce();
        await vi.advanceTimersByTimeAsync(10_000);
        await waitUntil.mock.calls[0]?.[0];
        expect(send).toHaveBeenCalledOnce();
        expect(database.sqlite.prepare("SELECT state FROM inquiry_notifications").all()).toEqual([
          { state },
        ]);
      });

      it.each(["inquiries", "inquiry_notifications"])(
        "keeps neither row and sends nothing when the %s insert fails",
        async (table) => {
          database.sqlite.exec(
            `CREATE TRIGGER reject BEFORE INSERT ON ${table} BEGIN SELECT RAISE(ABORT, 'full'); END`,
          );
          const response = await submit();
          expect(response.status).toBe(500);
          expect(await response.text()).toBe("");
          expect(readRecords(log.mock.calls)).toMatchObject([
            { operation: "createInquiry", status: 500, errorCode: "ERR_SQLITE_ERROR" },
          ]);
          expect(JSON.stringify(log.mock.calls)).not.toMatch(/jane@|Jane/);
          expect([count("inquiries"), count("inquiry_notifications")]).toEqual([0, 0]);
          expect(send).not.toHaveBeenCalled();
          expect(waitUntil).not.toHaveBeenCalled();
        },
      );
    });
  });
});
