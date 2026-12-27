import type { D1Database } from "@cloudflare/workers-types";
import type { APIEvent } from "./api/types.ts";
import { describe, expect, it, vi } from "vitest";
import type { AppDb } from "../db/client.ts";
import type { InquiryRow } from "../db/schema.ts";
import { POST } from "./api/routes/inquiries.ts";
import { createInquiry, deleteInquiry, listInquiries, updateInquiry } from "./inquiries.ts";

function buildInquiryRow(overrides: Partial<InquiryRow> = {}): InquiryRow {
  const now = new Date("2026-06-01T12:00:00.000Z");
  return {
    id: "inq-1",
    name: "Jane Golfer",
    email: "jane@example.com",
    journeySlug: "across-iberia",
    groupSize: "4 golfers",
    preferredSeason: "Autumn 2026",
    message: "Interested in the Iberian itinerary.",
    locale: "en",
    status: "new",
    adminNotes: "",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createMockInquiryDb(options: {
  selectRows?: readonly InquiryRow[];
  insertReturning?: readonly InquiryRow[];
  updateReturning?: readonly InquiryRow[];
  deleteReturning?: readonly { id: string }[];
}): AppDb {
  const select = vi.fn(() => {
    const terminal = Promise.resolve(options.selectRows ?? []);
    const chain = {
      from: vi.fn(() => chain),
      where: vi.fn(() => chain),
      orderBy: vi.fn(() => terminal),
    };
    return chain;
  });

  const insert = vi.fn(() => {
    const chain = {
      values: vi.fn(() => chain),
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

describe("src/server/inquiries", () => {
  describe("repository functions with DB", () => {
    it("creates, lists, updates, and deletes inquiries", async () => {
      const row = buildInquiryRow();
      const dbCreate = createMockInquiryDb({ insertReturning: [row] });
      const created = await createInquiry(dbCreate, {
        name: row.name,
        email: row.email,
        journeySlug: row.journeySlug,
        groupSize: row.groupSize,
        preferredSeason: row.preferredSeason,
        message: row.message,
        locale: "en",
      });
      expect(created.id).toBe("inq-1");
      expect(created.createdAt).toBe("2026-06-01T12:00:00.000Z");

      const dbList = createMockInquiryDb({ selectRows: [row] });
      expect(await listInquiries(dbList)).toHaveLength(1);
      expect(await listInquiries(dbList, "new")).toHaveLength(1);

      const updatedRow = buildInquiryRow({ status: "contacted", adminNotes: "Followed up" });
      const dbUpdate = createMockInquiryDb({ updateReturning: [updatedRow] });
      const updated = await updateInquiry(dbUpdate, "inq-1", {
        status: "contacted",
        adminNotes: "Followed up",
      });
      expect(updated?.status).toBe("contacted");
      expect(updated?.adminNotes).toBe("Followed up");

      const dbMissingUpdate = createMockInquiryDb({ updateReturning: [] });
      expect(
        await updateInquiry(dbMissingUpdate, "missing", { status: "archived" }),
      ).toBeUndefined();

      const dbDelete = createMockInquiryDb({ deleteReturning: [{ id: "inq-1" }] });
      expect(await deleteInquiry(dbDelete, "inq-1")).toBe(true);

      const dbDeleteMissing = createMockInquiryDb({ deleteReturning: [] });
      expect(await deleteInquiry(dbDeleteMissing, "missing")).toBe(false);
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
