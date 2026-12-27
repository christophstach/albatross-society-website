import type { APIEvent } from "./api/types.ts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./api/routes/inquiries.ts";
import { StorageUnavailableError } from "./errors.ts";
import {
  createInquiry,
  deleteInquiry,
  listInquiries,
  updateInquiry,
  type CreateInquiryInput,
} from "./inquiries.ts";
import { createTestDb } from "./sqlite-d1.mock.ts";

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
      expect(log.mock.calls).toEqual([
        ["Stored row could not be read.", { table: "inquiry_notifications", id }],
      ]);
    });

    it("falls back to the default locale and reports an unreadable row without its contents", async () => {
      const { db, sqlite } = database;
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const { id } = await createInquiry(db, input);

      sqlite.exec("UPDATE inquiries SET locale = 'fr'");
      expect((await listInquiries(db))[0]?.locale).toBe("en");

      sqlite.exec("UPDATE inquiries SET status = 'lost'");
      await expect(listInquiries(db)).rejects.toBeInstanceOf(StorageUnavailableError);
      expect(log.mock.calls).toEqual([
        ["Stored row could not be read.", { table: "inquiries", id }],
      ]);
    });
  });

  describe("POST /api/inquiries", () => {
    it("returns 400 on invalid JSON body", async () => {
      const event: APIEvent = {
        request: new Request("https://albatross-society.com/api/inquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{bad-json",
        }),
      };

      const response = (await POST(event)) as Response;
      expect(response.status).toBe(400);
    });

    it("returns 400 on validation errors", async () => {
      const event: APIEvent = {
        request: new Request("https://albatross-society.com/api/inquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: "Jane", email: "not-valid", website: "", elapsedMs: 3000 }),
        }),
      };

      const response = (await POST(event)) as Response;
      expect(response.status).toBe(400);
      const body = (await response.json()) as { error: string };
      expect(body.error).toContain("email");
    });

    it("returns 503 when D1 binding is unavailable", async () => {
      const event: APIEvent = {
        request: new Request("https://albatross-society.com/api/inquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Jane Golfer",
            email: "jane@example.com",
            website: "",
            elapsedMs: 3000,
          }),
        }),
      };

      const response = (await POST(event)) as Response;
      expect(response.status).toBe(503);
      const body = (await response.json()) as { error: string };
      expect(body).toEqual({ error: "Database unavailable" });
    });

    describe("with a database", () => {
      let database: ReturnType<typeof createTestDb>;
      const send = vi.fn<() => Promise<unknown>>();
      const waitUntil = vi.fn<(task: Promise<void>) => void>();
      const submit = async () => {
        const request = new Request("https://albatross-society.com/api/inquiries", {
          method: "POST",
          body: JSON.stringify({
            name: "Jane Golfer",
            email: "jane@example.com",
            website: "",
            elapsedMs: 3000,
          }),
        });
        return POST({
          request: Object.assign(request, { waitUntil }),
          env: { DB: database.DB, INQUIRY_EMAIL: { send } },
        });
      };
      const count = (table: string) =>
        database.sqlite.prepare(`SELECT * FROM ${table}`).all().length;

      beforeEach(() => {
        database = createTestDb();
        send.mockReset();
        waitUntil.mockReset();
        vi.spyOn(console, "log").mockImplementation(() => undefined);
        vi.spyOn(console, "error").mockImplementation(() => undefined);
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
          await expect(submit()).rejects.toThrow();
          expect([count("inquiries"), count("inquiry_notifications")]).toEqual([0, 0]);
          expect(send).not.toHaveBeenCalled();
          expect(waitUntil).not.toHaveBeenCalled();
        },
      );
    });
  });
});
