import type { D1Database } from "@cloudflare/workers-types";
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
      expect(await listInquiries(db)).toEqual([created]);
      expect(await listInquiries(db, "new")).toEqual([created]);
      expect(await listInquiries(db, "archived")).toEqual([]);

      const changes = { status: "contacted", adminNotes: "Followed up" } as const;
      expect(await updateInquiry(db, created.id, changes)).toMatchObject({ ...input, ...changes });
      expect(await updateInquiry(db, "missing", { status: "archived" })).toBeUndefined();

      expect(await deleteInquiry(db, created.id)).toBe(true);
      expect(await deleteInquiry(db, created.id)).toBe(false);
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

    it.each(["success", "failed delivery", "failed insert"])(
      "handles %s with the notification binding",
      async (scenario) => {
        const send = vi.fn(async () => {
          if (scenario === "failed delivery") throw new Error("private provider details");
        });
        const waitUntil = vi.fn<(task: Promise<void>) => void>();
        const message = "高爾夫旅行 <script>請聯絡我</script>";

        const fakeD1 = {
          prepare: vi.fn(() => {
            if (scenario === "failed insert") throw new Error("insert failed");
            const stmt = {
              bind: vi.fn(() => stmt),
              raw: vi.fn(async () => [
                [
                  "persisted-inq-id",
                  "Jane Golfer",
                  "jane@example.com",
                  "across-iberia",
                  "4 golfers",
                  "Autumn 2026",
                  message,
                  "zh-Hant",
                  "new",
                  "",
                  Date.parse("2026-06-01T12:00:00.000Z"),
                  Date.parse("2026-06-01T12:00:00.000Z"),
                ],
              ]),
              all: vi.fn(async () => ({ results: [], success: true, meta: {} })),
              run: vi.fn(async () => ({ results: [], success: true, meta: {} })),
              first: vi.fn(async () => null),
            };
            return stmt;
          }),
        } as unknown as D1Database;

        const event: APIEvent = {
          request: new Request("https://albatross-society.com/api/inquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: "Jane Golfer",
              email: "jane@example.com",
              journeySlug: "across-iberia",
              groupSize: "4 golfers",
              preferredSeason: "Autumn 2026",
              message: message,
              locale: "zh-Hant",
              website: "",
              elapsedMs: 3000,
            }),
          }),
          env: { DB: fakeD1, INQUIRY_EMAIL: { send }, SITE_URL: "https://example.com" },
        };

        Object.assign(event.request, { waitUntil });
        if (scenario === "failed insert") {
          await expect(POST(event)).rejects.toThrow();
          expect(send).not.toHaveBeenCalled();
          return;
        }
        const response = (await POST(event)) as Response;
        expect(waitUntil).toHaveBeenCalledOnce();
        await waitUntil.mock.calls[0]![0];
        expect(send).toHaveBeenCalledExactlyOnceWith({
          from: { name: "Albatross Society", email: "concierge@albatross-society.com" },
          to: "salomelee128@gmail.com",
          replyTo: "jane@example.com",
          subject: "New inquiry — Jane Golfer",
          text: expect.stringContaining(message),
          html: expect.stringContaining(
            'href="https://example.com/admin/inquiries?inquiry=persisted-inq-id"',
          ),
        });
        expect(send).toHaveBeenCalledWith(
          expect.objectContaining({ html: expect.stringContaining("&lt;script&gt;") }),
        );
        expect(response.status).toBe(201);
        const body = (await response.json()) as { ok: boolean; id: string };
        expect(body).toEqual({ ok: true, id: "persisted-inq-id" });
      },
    );
  });
});
