// @vitest-environment node

import type { APIEvent } from "filesystem-routing/api";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../../../content/journeys/index.ts";
import type { AppDb } from "../../../db/client.ts";
import type { AdminUser } from "../../../server/auth.ts";
import type { InquiryRecord } from "../../../server/inquiries.ts";
import type { JourneyRecord } from "../../../server/journeys.ts";
import type { MediaAsset } from "../../../server/media.ts";
import type { SiteMediaSlotEntry } from "../../../server/siteMedia.ts";

const mockRequireAdmin = vi.fn();
const mockListAllJourneys = vi.fn();
const mockGetJourneyRecordBySlug = vi.fn();
const mockCreateJourney = vi.fn();
const mockUpdateJourney = vi.fn();
const mockDeleteJourney = vi.fn();
const mockListInquiries = vi.fn();
const mockUpdateInquiry = vi.fn();
const mockDeleteInquiry = vi.fn();
const mockListMedia = vi.fn();
const mockUploadMedia = vi.fn();
const mockDeleteMedia = vi.fn();
const mockListSiteMedia = vi.fn();
const mockUpsertSiteMediaSlot = vi.fn();
const mockResetSiteMediaSlot = vi.fn();

vi.mock("../../../server/auth.ts", () => ({
  requireAdmin: (...args: unknown[]) => mockRequireAdmin(...args),
}));

vi.mock("../../../server/journeys.ts", async () => {
  const actual = await vi.importActual<typeof import("../../../server/journeys.ts")>(
    "../../../server/journeys.ts",
  );
  return {
    ...actual,
    listAllJourneys: (...args: unknown[]) => mockListAllJourneys(...args),
    getJourneyRecordBySlug: (...args: unknown[]) => mockGetJourneyRecordBySlug(...args),
    createJourney: (...args: unknown[]) => mockCreateJourney(...args),
    updateJourney: (...args: unknown[]) => mockUpdateJourney(...args),
    deleteJourney: (...args: unknown[]) => mockDeleteJourney(...args),
  };
});

vi.mock("../../../server/inquiries.ts", async () => {
  const actual = await vi.importActual<typeof import("../../../server/inquiries.ts")>(
    "../../../server/inquiries.ts",
  );
  return {
    ...actual,
    listInquiries: (...args: unknown[]) => mockListInquiries(...args),
    updateInquiry: (...args: unknown[]) => mockUpdateInquiry(...args),
    deleteInquiry: (...args: unknown[]) => mockDeleteInquiry(...args),
  };
});

vi.mock("../../../server/media.ts", async () => {
  const actual = await vi.importActual<typeof import("../../../server/media.ts")>(
    "../../../server/media.ts",
  );
  return {
    ...actual,
    listMedia: (...args: unknown[]) => mockListMedia(...args),
    uploadMedia: (...args: unknown[]) => mockUploadMedia(...args),
    deleteMedia: (...args: unknown[]) => mockDeleteMedia(...args),
  };
});

vi.mock("../../../server/siteMedia.ts", async () => {
  const actual = await vi.importActual<typeof import("../../../server/siteMedia.ts")>(
    "../../../server/siteMedia.ts",
  );
  return {
    ...actual,
    listSiteMedia: (...args: unknown[]) => mockListSiteMedia(...args),
    upsertSiteMediaSlot: (...args: unknown[]) => mockUpsertSiteMediaSlot(...args),
    resetSiteMediaSlot: (...args: unknown[]) => mockResetSiteMediaSlot(...args),
  };
});

import { DELETE as deleteInquiryHandler, PATCH as patchInquiryHandler } from "./inquiries/[id].ts";
import { GET as listInquiriesHandler } from "./inquiries/index.ts";
import {
  DELETE as deleteJourneyHandler,
  GET as getJourneyHandler,
  PUT as updateJourneyHandler,
} from "./journeys/[slug].ts";
import { GET as listJourneysHandler, POST as createJourneyHandler } from "./journeys/index.ts";
import { DELETE as deleteMediaHandler } from "./media/[key].ts";
import { GET as listMediaHandler, POST as uploadMediaHandler } from "./media/index.ts";
import {
  DELETE as resetSiteMediaHandler,
  PUT as updateSiteMediaHandler,
} from "./site-media/[slot].ts";
import { GET as listSiteMediaHandler } from "./site-media/index.ts";

const MOCK_DB = {} as AppDb;
const MOCK_USER: AdminUser = {
  id: "admin-1",
  email: "admin@albatross-society.org",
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

function makeEvent(url: string, init?: RequestInit, params?: Record<string, string>): APIEvent {
  return {
    request: new Request(url, init),
    ...(params ? { params } : {}),
  };
}

describe("Admin API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("authentication enforcement", () => {
    it("returns 401 across all admin endpoints when unauthenticated", async () => {
      mockRequireAdmin.mockResolvedValue(unauthenticatedResult());

      const responses = (await Promise.all([
        listJourneysHandler(makeEvent("https://albatross-society.org/api/admin/journeys")),
        createJourneyHandler(
          makeEvent("https://albatross-society.org/api/admin/journeys", {
            method: "POST",
            body: JSON.stringify(buildValidJourneyPayload()),
          }),
        ),
        getJourneyHandler(
          makeEvent("https://albatross-society.org/api/admin/journeys/across-iberia", undefined, {
            slug: "across-iberia",
          }),
        ),
        updateJourneyHandler(
          makeEvent(
            "https://albatross-society.org/api/admin/journeys/across-iberia",
            { method: "PUT", body: JSON.stringify(buildValidJourneyPayload()) },
            { slug: "across-iberia" },
          ),
        ),
        deleteJourneyHandler(
          makeEvent(
            "https://albatross-society.org/api/admin/journeys/across-iberia",
            { method: "DELETE" },
            { slug: "across-iberia" },
          ),
        ),
        listInquiriesHandler(makeEvent("https://albatross-society.org/api/admin/inquiries")),
        patchInquiryHandler(
          makeEvent(
            "https://albatross-society.org/api/admin/inquiries/inq-1",
            { method: "PATCH", body: JSON.stringify({ status: "contacted" }) },
            { id: "inq-1" },
          ),
        ),
        deleteInquiryHandler(
          makeEvent(
            "https://albatross-society.org/api/admin/inquiries/inq-1",
            { method: "DELETE" },
            { id: "inq-1" },
          ),
        ),
        listMediaHandler(makeEvent("https://albatross-society.org/api/admin/media")),
        uploadMediaHandler(
          makeEvent("https://albatross-society.org/api/admin/media", { method: "POST" }),
        ),
        deleteMediaHandler(
          makeEvent(
            "https://albatross-society.org/api/admin/media/sample.webp",
            { method: "DELETE" },
            { key: "sample.webp" },
          ),
        ),
        listSiteMediaHandler(makeEvent("https://albatross-society.org/api/admin/site-media")),
        updateSiteMediaHandler(
          makeEvent(
            "https://albatross-society.org/api/admin/site-media/home.hero",
            { method: "PUT", body: JSON.stringify({ imageUrl: "/images/hero-iberia-golf.webp" }) },
            { slot: "home.hero" },
          ),
        ),
        resetSiteMediaHandler(
          makeEvent(
            "https://albatross-society.org/api/admin/site-media/home.hero",
            { method: "DELETE" },
            { slot: "home.hero" },
          ),
        ),
      ])) as Response[];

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

      const response = (await listJourneysHandler(
        makeEvent("https://albatross-society.org/api/admin/journeys"),
      )) as Response;

      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.json()).toEqual({ journeys: [SAMPLE_JOURNEY_RECORD] });
    });

    it("POST returns 400 on invalid payload", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const response = (await createJourneyHandler(
        makeEvent("https://albatross-society.org/api/admin/journeys", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: "INVALID SLUG" }),
        }),
      )) as Response;

      expect(response.status).toBe(400);
      expect(mockCreateJourney).not.toHaveBeenCalled();
    });

    it("POST returns 409 when slug already exists", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockGetJourneyRecordBySlug.mockResolvedValue(SAMPLE_JOURNEY_RECORD);

      const response = (await createJourneyHandler(
        makeEvent("https://albatross-society.org/api/admin/journeys", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildValidJourneyPayload({ slug: "across-iberia" })),
        }),
      )) as Response;

      expect(response.status).toBe(409);
      expect(mockCreateJourney).not.toHaveBeenCalled();
    });

    it("POST creates journey and returns 201", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockGetJourneyRecordBySlug.mockResolvedValue(undefined);
      const created = { ...SAMPLE_JOURNEY_RECORD, slug: "scottish-highlands" };
      mockCreateJourney.mockResolvedValue(created);

      const response = (await createJourneyHandler(
        makeEvent("https://albatross-society.org/api/admin/journeys", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildValidJourneyPayload()),
        }),
      )) as Response;

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ journey: created });
    });
  });

  describe("/api/admin/journeys/[slug]", () => {
    it("GET returns 200 with journey or 404 when missing", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockGetJourneyRecordBySlug.mockResolvedValueOnce(SAMPLE_JOURNEY_RECORD);

      const okRes = (await getJourneyHandler(
        makeEvent("https://albatross-society.org/api/admin/journeys/across-iberia", undefined, {
          slug: "across-iberia",
        }),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ journey: SAMPLE_JOURNEY_RECORD });

      mockGetJourneyRecordBySlug.mockResolvedValueOnce(undefined);
      const notFoundRes = (await getJourneyHandler(
        makeEvent("https://albatross-society.org/api/admin/journeys/missing", undefined, {
          slug: "missing",
        }),
      )) as Response;
      expect(notFoundRes.status).toBe(404);
    });

    it("PUT validates payload, updates journey, or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badRes = (await updateJourneyHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/journeys/across-iberia",
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug: "across-iberia", status: "unknown" }),
          },
          { slug: "across-iberia" },
        ),
      )) as Response;
      expect(badRes.status).toBe(400);

      mockUpdateJourney.mockResolvedValueOnce(SAMPLE_JOURNEY_RECORD);
      const okRes = (await updateJourneyHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/journeys/across-iberia",
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildValidJourneyPayload({ slug: "across-iberia" })),
          },
          { slug: "across-iberia" },
        ),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ journey: SAMPLE_JOURNEY_RECORD });

      mockUpdateJourney.mockResolvedValueOnce(undefined);
      const missingRes = (await updateJourneyHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/journeys/across-iberia",
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildValidJourneyPayload({ slug: "across-iberia" })),
          },
          { slug: "across-iberia" },
        ),
      )) as Response;
      expect(missingRes.status).toBe(404);
    });

    it("DELETE removes journey or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockDeleteJourney.mockResolvedValueOnce(true);

      const okRes = (await deleteJourneyHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/journeys/across-iberia",
          { method: "DELETE" },
          { slug: "across-iberia" },
        ),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ ok: true });

      mockDeleteJourney.mockResolvedValueOnce(false);
      const missingRes = (await deleteJourneyHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/journeys/missing",
          { method: "DELETE" },
          { slug: "missing" },
        ),
      )) as Response;
      expect(missingRes.status).toBe(404);
    });
  });

  describe("/api/admin/inquiries", () => {
    it("GET lists inquiries with optional status filter and rejects invalid status", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockListInquiries.mockResolvedValue([SAMPLE_INQUIRY_RECORD]);

      const okRes = (await listInquiriesHandler(
        makeEvent("https://albatross-society.org/api/admin/inquiries?status=new"),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(mockListInquiries).toHaveBeenCalledWith(MOCK_DB, "new");
      expect(await okRes.json()).toEqual({ inquiries: [SAMPLE_INQUIRY_RECORD] });

      const badRes = (await listInquiriesHandler(
        makeEvent("https://albatross-society.org/api/admin/inquiries?status=bogus"),
      )) as Response;
      expect(badRes.status).toBe(400);
    });

    it("PATCH validates input, updates inquiry, or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badRes = (await patchInquiryHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/inquiries/inq-1",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          },
          { id: "inq-1" },
        ),
      )) as Response;
      expect(badRes.status).toBe(400);

      const updated: InquiryRecord = {
        ...SAMPLE_INQUIRY_RECORD,
        status: "contacted",
        adminNotes: "Sent initial itinerary.",
      };
      mockUpdateInquiry.mockResolvedValueOnce(updated);

      const okRes = (await patchInquiryHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/inquiries/inq-1",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "contacted", adminNotes: "Sent initial itinerary." }),
          },
          { id: "inq-1" },
        ),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ inquiry: updated });

      mockUpdateInquiry.mockResolvedValueOnce(undefined);
      const missingRes = (await patchInquiryHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/inquiries/inq-999",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "archived" }),
          },
          { id: "inq-999" },
        ),
      )) as Response;
      expect(missingRes.status).toBe(404);
    });

    it("DELETE removes inquiry or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());
      mockDeleteInquiry.mockResolvedValueOnce(true);

      const okRes = (await deleteInquiryHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/inquiries/inq-1",
          { method: "DELETE" },
          { id: "inq-1" },
        ),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ ok: true });

      mockDeleteInquiry.mockResolvedValueOnce(false);
      const missingRes = (await deleteInquiryHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/inquiries/inq-999",
          { method: "DELETE" },
          { id: "inq-999" },
        ),
      )) as Response;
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

      const res = (await listMediaHandler(
        makeEvent("https://albatross-society.org/api/admin/media"),
      )) as Response;
      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(await res.json()).toEqual({ assets: [sampleAsset] });
    });

    it("POST uploads a multipart file or returns validation error", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const missingFileForm = new FormData();
      const badRes = (await uploadMediaHandler(
        makeEvent("https://albatross-society.org/api/admin/media", {
          method: "POST",
          body: missingFileForm,
        }),
      )) as Response;
      expect(badRes.status).toBe(400);

      mockUploadMedia.mockResolvedValueOnce({ ok: true, asset: sampleAsset });
      const goodForm = new FormData();
      goodForm.append(
        "file",
        new File([new Uint8Array([1, 2, 3])], "fairway.webp", { type: "image/webp" }),
      );
      const okRes = (await uploadMediaHandler(
        makeEvent("https://albatross-society.org/api/admin/media", {
          method: "POST",
          body: goodForm,
        }),
      )) as Response;
      expect(okRes.status).toBe(201);
      expect(await okRes.json()).toEqual({ asset: sampleAsset });
    });

    it("DELETE removes a media asset, rejects invalid key, or returns 404", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badKeyRes = (await deleteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/media/bad",
          { method: "DELETE" },
          { key: "../bad.webp" },
        ),
      )) as Response;
      expect(badKeyRes.status).toBe(400);

      mockDeleteMedia.mockResolvedValueOnce(true);
      const okRes = (await deleteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/media/fairway-123.webp",
          { method: "DELETE" },
          { key: "fairway-123.webp" },
        ),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ deleted: true, key: "fairway-123.webp" });

      mockDeleteMedia.mockResolvedValueOnce(false);
      const missingRes = (await deleteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/media/missing.webp",
          { method: "DELETE" },
          { key: "missing.webp" },
        ),
      )) as Response;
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

      const res = (await listSiteMediaHandler(
        makeEvent("https://albatross-society.org/api/admin/site-media"),
      )) as Response;
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ slots: [sampleSlotEntry] });
    });

    it("PUT validates slot and payload and updates slot", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badSlotRes = (await updateSiteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/site-media/unknown.slot",
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageUrl: "/api/media/hero-custom.webp" }),
          },
          { slot: "unknown.slot" },
        ),
      )) as Response;
      expect(badSlotRes.status).toBe(400);

      const badUrlRes = (await updateSiteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/site-media/home.hero",
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageUrl: "javascript:alert(1)" }),
          },
          { slot: "home.hero" },
        ),
      )) as Response;
      expect(badUrlRes.status).toBe(400);

      mockUpsertSiteMediaSlot.mockResolvedValueOnce(sampleSlotEntry);
      const okRes = (await updateSiteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/site-media/home.hero",
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageUrl: "/api/media/hero-custom.webp",
              imageKey: "hero-custom.webp",
            }),
          },
          { slot: "home.hero" },
        ),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ slot: sampleSlotEntry });
    });

    it("DELETE resets a slot to its default image or rejects invalid slot", async () => {
      mockRequireAdmin.mockResolvedValue(authenticatedResult());

      const badSlotRes = (await resetSiteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/site-media/invalid.slot",
          { method: "DELETE" },
          { slot: "invalid.slot" },
        ),
      )) as Response;
      expect(badSlotRes.status).toBe(400);

      const resetEntry: SiteMediaSlotEntry = {
        ...sampleSlotEntry,
        image: sampleSlotEntry.defaultImage,
        isCustomized: false,
        updatedAt: undefined,
      };
      mockResetSiteMediaSlot.mockResolvedValueOnce(resetEntry);
      const okRes = (await resetSiteMediaHandler(
        makeEvent(
          "https://albatross-society.org/api/admin/site-media/home.hero",
          { method: "DELETE" },
          { slot: "home.hero" },
        ),
      )) as Response;
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ slot: resetEntry });
    });
  });
});
