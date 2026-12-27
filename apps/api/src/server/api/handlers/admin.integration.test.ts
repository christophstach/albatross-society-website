import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "@albatross/web/content/journeys";
import type { AdminUser, requireAdmin } from "../../auth.ts";
import type {
  deleteInquiry,
  InquiryRecord,
  listInquiries,
  updateInquiry,
} from "../../inquiries.ts";
import type {
  createJourney,
  deleteJourney,
  getJourneyRecordBySlug,
  JourneyRecord,
  listAllJourneys,
  updateJourney,
} from "../../journeys.ts";
import type { deleteMedia, listMedia, MediaAsset, uploadMedia } from "../../media.ts";
import type {
  listSiteMedia,
  resetSiteMediaSlot,
  SiteMediaSlotEntry,
  upsertSiteMediaSlot,
} from "../../siteMedia.ts";

const mockRequireAdmin = vi.hoisted(() => vi.fn<typeof requireAdmin>());
const mockListAllJourneys = vi.hoisted(() => vi.fn<typeof listAllJourneys>());
const mockGetJourneyRecordBySlug = vi.hoisted(() => vi.fn<typeof getJourneyRecordBySlug>());
const mockCreateJourney = vi.hoisted(() => vi.fn<typeof createJourney>());
const mockUpdateJourney = vi.hoisted(() => vi.fn<typeof updateJourney>());
const mockDeleteJourney = vi.hoisted(() => vi.fn<typeof deleteJourney>());
const mockListInquiries = vi.hoisted(() => vi.fn<typeof listInquiries>());
const mockUpdateInquiry = vi.hoisted(() => vi.fn<typeof updateInquiry>());
const mockDeleteInquiry = vi.hoisted(() => vi.fn<typeof deleteInquiry>());
const mockListMedia = vi.hoisted(() => vi.fn<typeof listMedia>());
const mockUploadMedia = vi.hoisted(() => vi.fn<typeof uploadMedia>());
const mockDeleteMedia = vi.hoisted(() => vi.fn<typeof deleteMedia>());
const mockListSiteMedia = vi.hoisted(() => vi.fn<typeof listSiteMedia>());
const mockUpsertSiteMediaSlot = vi.hoisted(() => vi.fn<typeof upsertSiteMediaSlot>());
const mockResetSiteMediaSlot = vi.hoisted(() => vi.fn<typeof resetSiteMediaSlot>());

vi.mock("../../auth.ts", async () => ({
  ...(await vi.importActual<typeof import("../../auth.ts")>("../../auth.ts")),
  requireAdmin: mockRequireAdmin,
}));

vi.mock("../../journeys.ts", async () => {
  const actual = await vi.importActual<typeof import("../../journeys.ts")>("../../journeys.ts");
  return {
    ...actual,
    listAllJourneys: mockListAllJourneys,
    getJourneyRecordBySlug: mockGetJourneyRecordBySlug,
    createJourney: mockCreateJourney,
    updateJourney: mockUpdateJourney,
    deleteJourney: mockDeleteJourney,
  };
});

vi.mock("../../inquiries.ts", async () => {
  const actual = await vi.importActual<typeof import("../../inquiries.ts")>("../../inquiries.ts");
  return {
    ...actual,
    listInquiries: mockListInquiries,
    updateInquiry: mockUpdateInquiry,
    deleteInquiry: mockDeleteInquiry,
  };
});

vi.mock("../../media.ts", async () => {
  const actual = await vi.importActual<typeof import("../../media.ts")>("../../media.ts");
  return {
    ...actual,
    listMedia: mockListMedia,
    uploadMedia: mockUploadMedia,
    deleteMedia: mockDeleteMedia,
  };
});

vi.mock("../../siteMedia.ts", async () => {
  const actual = await vi.importActual<typeof import("../../siteMedia.ts")>("../../siteMedia.ts");
  return {
    ...actual,
    listSiteMedia: mockListSiteMedia,
    upsertSiteMediaSlot: mockUpsertSiteMediaSlot,
    resetSiteMediaSlot: mockResetSiteMediaSlot,
  };
});

import { RATE_LIMITS } from "../../rate-limits.ts";
import { createTestDb } from "../../sqlite-d1.mock.ts";
import { handleApi } from "../router.ts";

const { db: MOCK_DB, sqlite } = createTestDb();
afterAll(() => sqlite.close());

const MOCK_USER: AdminUser = {
  id: "admin-1",
  email: "admin@albatross-society.com",
  name: "Society Admin",
  avatarUrl: null,
};

const SAMPLE_JOURNEY_RECORD: JourneyRecord = {
  ...ACROSS_IBERIA_JOURNEY,
  id: "journey-1",
  sortOrder: 0,
  createdAt: "2026-06-01T10:00:00.000Z",
  updatedAt: "2026-06-01T10:00:00.000Z",
};

const SAMPLE_INQUIRY_RECORD: InquiryRecord = {
  id: "inq-1",
  name: "Claire Lin",
  email: "claire@example.com",
  journeySlug: "across-iberia",
  groupSize: "couple",
  preferredSeason: "spring",
  message: "Interested in March dates.",
  locale: "en",
  status: "new",
  adminNotes: "",
  createdAt: "2026-06-01T12:00:00.000Z",
  updatedAt: "2026-06-01T12:00:00.000Z",
};

function buildValidJourneyPayload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ...ACROSS_IBERIA_JOURNEY,
    slug: "scottish-highlands",
    sortOrder: 1,
    ...overrides,
  };
}

function unauthenticatedResult() {
  return {
    ok: false as const,
    response: Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    ),
  };
}

function authenticatedResult() {
  return {
    ok: true as const,
    user: MOCK_USER,
    db: MOCK_DB,
  };
}

const origin = "https://albatross-society.com";
const env = {
  BETTER_AUTH_URL: origin,
  VITE_DEPLOY_STAGE: "dev",
  ...Object.fromEntries(
    Object.values(RATE_LIMITS).map(({ binding }) => [
      binding,
      { limit: async () => ({ success: true }) },
    ]),
  ),
};

function send(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Origin", origin);
  return handleApi(new Request(url, { ...init, headers }), env);
}

describe("Admin API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("authentication enforcement", () => {
    it("returns 401 across all admin endpoints when unauthenticated", async () => {
      mockRequireAdmin.mockResolvedValue(unauthenticatedResult());

      const responses = await Promise.all([
        send("https://albatross-society.com/api/admin/journeys"),
        send("https://albatross-society.com/api/admin/journeys", {
          method: "POST",
          body: JSON.stringify(buildValidJourneyPayload()),
        }),
        send("https://albatross-society.com/api/admin/journeys/across-iberia"),
        send("https://albatross-society.com/api/admin/journeys/across-iberia", {
          method: "PUT",
          body: JSON.stringify(buildValidJourneyPayload()),
        }),
        send("https://albatross-society.com/api/admin/journeys/across-iberia", {
          method: "DELETE",
        }),
        send("https://albatross-society.com/api/admin/inquiries"),
        send("https://albatross-society.com/api/admin/inquiries/inq-1", {
          method: "PATCH",
          body: JSON.stringify({ status: "contacted" }),
        }),
        send("https://albatross-society.com/api/admin/inquiries/inq-1", { method: "DELETE" }),
        send("https://albatross-society.com/api/admin/media"),
        send("https://albatross-society.com/api/admin/media", { method: "POST" }),
        send("https://albatross-society.com/api/admin/media/sample.webp", { method: "DELETE" }),
        send("https://albatross-society.com/api/admin/site-media"),
        send("https://albatross-society.com/api/admin/site-media/home.hero", {
          method: "PUT",
          body: JSON.stringify({ imageUrl: "/images/hero-iberia-golf.webp" }),
        }),
        send("https://albatross-society.com/api/admin/site-media/home.hero", { method: "DELETE" }),
      ]);

      for (const response of responses) {
        expect(response.status).toBe(401);
      }
      expect(mockListAllJourneys).not.toHaveBeenCalled();
      expect(mockCreateJourney).not.toHaveBeenCalled();
      expect(mockListInquiries).not.toHaveBeenCalled();
      expect(mockListMedia).not.toHaveBeenCalled();
      expect(mockListSiteMedia).not.toHaveBeenCalled();
    });
  });

  describe("/api/admin/journeys", () => {
    it("GET lists all journeys when authenticated", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockListAllJourneys.mockResolvedValue([SAMPLE_JOURNEY_RECORD]);

      const response = await send("https://albatross-society.com/api/admin/journeys");

      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.json()).toEqual({ journeys: [SAMPLE_JOURNEY_RECORD] });
    });

    it("POST returns 400 on invalid payload", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const response = await send("https://albatross-society.com/api/admin/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "INVALID SLUG" }),
      });

      expect(response.status).toBe(400);
      expect(mockCreateJourney).not.toHaveBeenCalled();
    });

    it("POST returns 409 when slug already exists", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockGetJourneyRecordBySlug.mockResolvedValue(SAMPLE_JOURNEY_RECORD);

      const response = await send("https://albatross-society.com/api/admin/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildValidJourneyPayload({ slug: "across-iberia" })),
      });

      expect(response.status).toBe(409);
      expect(mockCreateJourney).not.toHaveBeenCalled();
    });

    it("POST creates journey and returns 201", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockGetJourneyRecordBySlug.mockResolvedValue(undefined);
      const created = { ...SAMPLE_JOURNEY_RECORD, slug: "scottish-highlands" };
      mockCreateJourney.mockResolvedValue(created);

      const response = await send("https://albatross-society.com/api/admin/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildValidJourneyPayload()),
      });

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ journey: created });
    });
  });

  describe("/api/admin/journeys/[slug]", () => {
    it("GET returns 200 with journey or 404 when missing", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockGetJourneyRecordBySlug.mockResolvedValueOnce(SAMPLE_JOURNEY_RECORD);

      const okRes = await send("https://albatross-society.com/api/admin/journeys/across-iberia");
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ journey: SAMPLE_JOURNEY_RECORD });

      mockGetJourneyRecordBySlug.mockResolvedValueOnce(undefined);
      const notFoundRes = await send("https://albatross-society.com/api/admin/journeys/missing");
      expect(notFoundRes.status).toBe(404);
    });

    it("PUT validates payload, updates journey, or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badRes = await send("https://albatross-society.com/api/admin/journeys/across-iberia", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "across-iberia", status: "unknown" }),
      });
      expect(badRes.status).toBe(400);

      mockUpdateJourney.mockResolvedValueOnce(SAMPLE_JOURNEY_RECORD);
      const okRes = await send("https://albatross-society.com/api/admin/journeys/across-iberia", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildValidJourneyPayload({ slug: "across-iberia" })),
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ journey: SAMPLE_JOURNEY_RECORD });

      mockUpdateJourney.mockResolvedValueOnce(undefined);
      const missingRes = await send(
        "https://albatross-society.com/api/admin/journeys/across-iberia",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildValidJourneyPayload({ slug: "across-iberia" })),
        },
      );
      expect(missingRes.status).toBe(404);
    });

    it("DELETE removes journey or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockDeleteJourney.mockResolvedValueOnce(true);

      const okRes = await send("https://albatross-society.com/api/admin/journeys/across-iberia", {
        method: "DELETE",
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ ok: true });

      mockDeleteJourney.mockResolvedValueOnce(false);
      const missingRes = await send("https://albatross-society.com/api/admin/journeys/missing", {
        method: "DELETE",
      });
      expect(missingRes.status).toBe(404);
    });
  });

  describe("/api/admin/inquiries", () => {
    it("GET lists inquiries with optional status filter and rejects invalid status", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      const listed = { ...SAMPLE_INQUIRY_RECORD, notification: null };
      mockListInquiries.mockResolvedValue([listed]);

      const okRes = await send("https://albatross-society.com/api/admin/inquiries?status=new");
      expect(okRes.status).toBe(200);
      expect(mockListInquiries).toHaveBeenCalledWith(MOCK_DB, "new");
      expect(await okRes.json()).toEqual({ inquiries: [listed] });

      const badRes = await send("https://albatross-society.com/api/admin/inquiries?status=bogus");
      expect(badRes.status).toBe(400);
    });

    it("PATCH validates input, updates inquiry, or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badRes = await send("https://albatross-society.com/api/admin/inquiries/inq-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(badRes.status).toBe(400);

      const updated: InquiryRecord = {
        ...SAMPLE_INQUIRY_RECORD,
        status: "contacted",
        adminNotes: "Sent initial itinerary.",
      };
      mockUpdateInquiry.mockResolvedValueOnce(updated);

      const okRes = await send("https://albatross-society.com/api/admin/inquiries/inq-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "contacted", adminNotes: "Sent initial itinerary." }),
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ inquiry: updated });

      mockUpdateInquiry.mockResolvedValueOnce(undefined);
      const missingRes = await send("https://albatross-society.com/api/admin/inquiries/inq-999", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      });
      expect(missingRes.status).toBe(404);
    });

    it("DELETE removes inquiry or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockDeleteInquiry.mockResolvedValueOnce(true);

      const okRes = await send("https://albatross-society.com/api/admin/inquiries/inq-1", {
        method: "DELETE",
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ ok: true });

      mockDeleteInquiry.mockResolvedValueOnce(false);
      const missingRes = await send("https://albatross-society.com/api/admin/inquiries/inq-999", {
        method: "DELETE",
      });
      expect(missingRes.status).toBe(404);
    });
  });

  describe("/api/admin/media", () => {
    const sampleAsset: MediaAsset = {
      key: "fairway-123.webp",
      url: "/api/media/fairway-123.webp",
      contentType: "image/webp",
      size: 1024,
      uploadedAt: "2026-06-01T12:00:00.000Z",
      originalName: "fairway.webp",
    };

    it("GET lists uploaded media assets", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockListMedia.mockResolvedValueOnce([sampleAsset]);

      const res = await send("https://albatross-society.com/api/admin/media");
      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(await res.json()).toEqual({ assets: [sampleAsset] });
    });

    it("POST uploads a multipart file or returns validation error", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const missingFileForm = new FormData();
      const badRes = await send("https://albatross-society.com/api/admin/media", {
        method: "POST",
        body: missingFileForm,
      });
      expect(badRes.status).toBe(400);

      mockUploadMedia.mockResolvedValueOnce({ ok: true, asset: sampleAsset });
      const goodForm = new FormData();
      goodForm.append(
        "file",
        new File([new Uint8Array([1, 2, 3])], "fairway.webp", { type: "image/webp" }),
      );
      const okRes = await send("https://albatross-society.com/api/admin/media", {
        method: "POST",
        body: goodForm,
      });
      expect(okRes.status).toBe(201);
      expect(await okRes.json()).toEqual({ asset: sampleAsset });
    });

    it("DELETE removes a media asset, rejects invalid key, or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badKeyRes = await send("https://albatross-society.com/api/admin/media/..%2Fbad.webp", {
        method: "DELETE",
      });
      expect(badKeyRes.status).toBe(400);

      mockDeleteMedia.mockResolvedValueOnce(true);
      const okRes = await send("https://albatross-society.com/api/admin/media/fairway-123.webp", {
        method: "DELETE",
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ deleted: true, key: "fairway-123.webp" });

      mockDeleteMedia.mockResolvedValueOnce(false);
      const missingRes = await send("https://albatross-society.com/api/admin/media/missing.webp", {
        method: "DELETE",
      });
      expect(missingRes.status).toBe(404);
    });
  });

  describe("/api/admin/site-media", () => {
    const sampleSlotEntry: SiteMediaSlotEntry = {
      slot: "home.hero",
      group: "home",
      label: "Home Hero",
      description: "Full-bleed opening photograph on the homepage.",
      image: { url: "/api/media/hero-custom.webp", key: "hero-custom.webp" },
      defaultImage: {
        url: "/images/hero-iberia-golf.webp",
        srcSet: "/images/hero-iberia-golf-mobile.webp 800w, /images/hero-iberia-golf.webp 1600w",
      },
      isCustomized: true,
      updatedAt: "2026-06-01T12:00:00.000Z",
    };

    it("GET lists all site media slots", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockListSiteMedia.mockResolvedValueOnce([sampleSlotEntry]);

      const res = await send("https://albatross-society.com/api/admin/site-media");
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ slots: [sampleSlotEntry] });
    });

    it("PUT validates slot and payload and updates slot", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badSlotRes = await send(
        "https://albatross-society.com/api/admin/site-media/unknown.slot",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageUrl: "/api/media/hero-custom.webp" }),
        },
      );
      expect(badSlotRes.status).toBe(400);

      const badUrlRes = await send("https://albatross-society.com/api/admin/site-media/home.hero", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: "javascript:alert(1)" }),
      });
      expect(badUrlRes.status).toBe(400);

      mockUpsertSiteMediaSlot.mockResolvedValueOnce(sampleSlotEntry);
      const okRes = await send("https://albatross-society.com/api/admin/site-media/home.hero", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: "/api/media/hero-custom.webp",
          imageKey: "hero-custom.webp",
        }),
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ slot: sampleSlotEntry });
    });

    it("DELETE resets a slot to its default image or rejects invalid slot", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badSlotRes = await send(
        "https://albatross-society.com/api/admin/site-media/invalid.slot",
        { method: "DELETE" },
      );
      expect(badSlotRes.status).toBe(400);

      const { updatedAt: _omitted, ...sampleWithoutUpdatedAt } = sampleSlotEntry;
      const resetEntry: SiteMediaSlotEntry = {
        ...sampleWithoutUpdatedAt,
        image: sampleSlotEntry.defaultImage,
        isCustomized: false,
      };
      mockResetSiteMediaSlot.mockResolvedValueOnce(resetEntry);
      const okRes = await send("https://albatross-society.com/api/admin/site-media/home.hero", {
        method: "DELETE",
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ slot: resetEntry });
    });
  });
});
