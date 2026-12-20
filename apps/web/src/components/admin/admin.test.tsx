import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../../content/journeys/across-iberia";
import type { MediaImage } from "../../content/media";
import AdminDashboardPage from "../../pages/admin/AdminDashboardPage";
import { AdminShell } from "./AdminShell";
import { ImageUploadField } from "./ImageUploadField";
import { InquiryList } from "./InquiryList";
import { JourneyEditor } from "./JourneyEditor";
import { getMapPresetById } from "./mapPresets";
import { MediaManager } from "./MediaManager";
import { RouteMapBuilder } from "./RouteMapBuilder";
import type {
  AdminInquiryDto,
  AdminJourneyDto,
  AdminMediaAssetDto,
  AdminSiteMediaSlotDto,
  AdminUserDto,
} from "./types";

const SAMPLE_USER: AdminUserDto = {
  id: "user-1",
  email: "admin@albatross-society.com",
  name: "Christoph Stach",
  avatarUrl: null,
};

const SAMPLE_JOURNEY: AdminJourneyDto = {
  ...ACROSS_IBERIA_JOURNEY,
  id: "journey-1",
  sortOrder: 1,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-02T12:00:00.000Z",
};

const SAMPLE_INQUIRIES: AdminInquiryDto[] = [
  {
    id: "inq-1",
    name: "Claire Lin",
    email: "claire@example.com",
    journeySlug: "across-iberia",
    groupSize: "small-group",
    preferredSeason: "spring",
    message: "Interested in April dates for 6 golfers.",
    locale: "en",
    status: "new",
    adminNotes: "",
    createdAt: "2026-12-02T09:30:00.000Z",
    updatedAt: "2026-12-02T09:30:00.000Z",
  },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  cleanup();
  flush();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("AdminShell", () => {
  it("renders navigation, user info, and children when authenticated", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ user: SAMPLE_USER }));

    const { getByRole, getByText } = render(() => (
      <AdminShell activePath="/admin">
        <h1>Dashboard</h1>
      </AdminShell>
    ));

    await waitFor(() => {
      expect(getByRole("heading", { level: 1, name: "Dashboard" })).toBeTruthy();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/me",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(getByText("Christoph Stach")).toBeTruthy();
    expect(getByText("admin@albatross-society.com")).toBeTruthy();
    expect(getByRole("link", { name: "Dashboard & Journeys" }).getAttribute("href")).toBe("/admin");
    expect(getByRole("link", { name: "New Journey" }).getAttribute("href")).toBe(
      "/admin/journeys/new",
    );
    expect(getByRole("link", { name: "Media" }).getAttribute("href")).toBe("/admin/media");
    expect(getByRole("link", { name: "Inquiries" }).getAttribute("href")).toBe("/admin/inquiries");
    expect(getByRole("link", { name: "View Site" }).getAttribute("href")).toBe("/");
  });

  it("marks the Media nav link as active when activePath is /admin/media", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(jsonResponse({ user: SAMPLE_USER }));

    const { getByRole } = render(() => (
      <AdminShell activePath="/admin/media">
        <h1>Media &amp; Images</h1>
      </AdminShell>
    ));

    await waitFor(() => {
      expect(getByRole("heading", { level: 1, name: "Media & Images" })).toBeTruthy();
    });

    const mediaLink = getByRole("link", { name: "Media" });
    expect(mediaLink.getAttribute("href")).toBe("/admin/media");
    expect(mediaLink.getAttribute("aria-current")).toBe("page");
  });

  it.each([401, 403])("shows redirecting state on %i from /api/auth/me", async (status) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(null, { status }));

    const { getByText } = render(() => (
      <AdminShell>
        <h1>Protected</h1>
      </AdminShell>
    ));

    await waitFor(() => {
      expect(getByText("Redirecting to admin sign-in…")).toBeTruthy();
    });
  });

  it("shows a retryable error when sign-out fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ user: SAMPLE_USER }))
      .mockResolvedValueOnce(jsonResponse({ ok: false }, 503));
    const { getByRole } = render(() => <AdminShell />);
    const button = await waitFor(() => getByRole("button", { name: "Sign Out" }));
    fireEvent.click(button);
    await waitFor(() => {
      expect(getByRole("alert").textContent).toContain("Unable to confirm sign-out");
      expect(button.hasAttribute("disabled")).toBe(false);
    });
  });

  it("posts to /api/auth/logout on Sign Out", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ user: SAMPLE_USER }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, logoutUrl: "/admin/login" }));

    const { getByRole, getByText } = render(() => (
      <AdminShell activePath="/admin">
        <h1>Dashboard</h1>
      </AdminShell>
    ));

    await waitFor(() => {
      expect(getByRole("button", { name: "Sign Out" })).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: "Sign Out" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/auth/logout",
        expect.objectContaining({ method: "POST", credentials: "same-origin" }),
      );
      expect(getByText("Redirecting to admin sign-in…")).toBeTruthy();
    });
  });
});

describe("JourneyEditor", () => {
  it("auto-generates slug from EN title and allows creating a draft with only EN title filled", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "scotland-links" } }, 201),
      );

    const { getByLabelText, getByRole } = render(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    const titleEn = getByLabelText("Title (EN)") as HTMLInputElement;
    fireEvent.input(titleEn, { target: { value: "Scotland Links" } });
    flush();

    const slugInput = getByLabelText("Slug") as HTMLInputElement;
    expect(slugInput.disabled).toBe(false);
    expect(slugInput.value).toBe("scotland-links");

    // Draft submission succeeds with only EN title filled (no ZH titles required)
    fireEvent.click(getByRole("button", { name: "Create Journey" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys",
        expect.objectContaining({ method: "POST" }),
      );
      expect(onSaved).toHaveBeenCalledWith("scotland-links");
    });

    const requestInit = fetchMock.mock.calls[0]?.[1];
    const parsedBody = JSON.parse(String(requestInit?.body)) as {
      slug: string;
      status: string;
      title: Record<string, string>;
    };
    expect(parsedBody.slug).toBe("scotland-links");
    expect(parsedBody.status).toBe("draft");
    expect(parsedBody.title.en).toBe("Scotland Links");
    expect(parsedBody.title["zh-Hans"]).toBe("");
  });

  it("navigates 4 steps, syncs stops & map presets, validates JSON, and shows sticky locale completeness", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "highland-links" } }, 201),
      );

    const { getByLabelText, getByRole, getByText } = render(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    // Step 1: Basics — fill EN and ZH-Hans titles, check completeness badge updates
    const enTab = getByRole("tab", { name: /EN/ });
    expect(enTab.textContent).toContain("0%");

    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Highland Links" } });
    flush();
    expect(enTab.textContent).not.toContain("0%");

    fireEvent.click(getByRole("tab", { name: /简体中文/ }));
    flush();
    const titleZhHans = getByLabelText("Title (简体中文)") as HTMLInputElement;
    expect(titleZhHans.value).toBe("");
    fireEvent.input(titleZhHans, { target: { value: "苏格兰高地" } });
    flush();

    // Navigate to Step 2: Route & Map via Next button
    fireEvent.click(getByRole("button", { name: "Next: Route & Map" }));
    flush();

    // Switch map preset to Scotland & Northern Isles
    fireEvent.click(getByRole("button", { name: "Scotland & Northern Isles" }));
    flush();

    // Add two stops and confirm map.stops & routeCurvePath sync automatically
    fireEvent.click(getByRole("button", { name: "Add Stop" }));
    fireEvent.click(getByRole("button", { name: "Add Stop" }));
    flush();

    expect(getByText("Route Stops (2)")).toBeTruthy();

    const mapTextarea = getByLabelText("JourneyMapConfig JSON") as HTMLTextAreaElement;
    const syncedMap = JSON.parse(mapTextarea.value) as {
      landmassPath: string;
      routeCurvePath: string;
      stops: { stopId: string; progress: number }[];
    };
    expect(syncedMap.landmassPath).toBe(getMapPresetById("scotland").landmassPath);
    expect(syncedMap.stops).toHaveLength(2);
    expect(syncedMap.stops[0]?.progress).toBe(0);
    expect(syncedMap.stops[1]?.progress).toBe(100);
    expect(syncedMap.routeCurvePath).toContain("M ");

    // Validate invalid JSON in Advanced panel
    const validJson = mapTextarea.value;
    fireEvent.input(mapTextarea, { target: { value: "{invalid json" } });
    flush();
    expect(getByRole("alert").textContent).toContain("Invalid JSON");

    // Restore valid JSON
    fireEvent.input(mapTextarea, { target: { value: validJson } });
    flush();

    // Navigate to Step 3: Inclusions and use quick-add starter
    fireEvent.click(getByRole("tab", { name: /Inclusions/ }));
    flush();
    fireEvent.click(getByRole("button", { name: "+ Preferred Golf Access" }));
    flush();
    expect(getByText("Step 3: Inclusions (1)")).toBeTruthy();

    // Navigate to Step 4: SEO & Publish and verify checklist + live preview render
    fireEvent.click(getByRole("button", { name: "Next: SEO & Publish" }));
    flush();
    expect(getByText("Translation Readiness")).toBeTruthy();
    expect(getByText(/Live Route Preview/)).toBeTruthy();

    // Submit draft journey
    fireEvent.click(getByRole("button", { name: "Create Journey" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys",
        expect.objectContaining({ method: "POST" }),
      );
      expect(onSaved).toHaveBeenCalledWith("highland-links");
    });

    const requestInit = fetchMock.mock.calls[0]?.[1];
    const parsedBody = JSON.parse(String(requestInit?.body)) as {
      slug: string;
      stops: unknown[];
      inclusions: unknown[];
      map: { landmassPath: string; stops: unknown[] };
    };
    expect(parsedBody.slug).toBe("highland-links");
    expect(parsedBody.stops).toHaveLength(2);
    expect(parsedBody.inclusions).toHaveLength(1);
    expect(parsedBody.map.landmassPath).toBe(getMapPresetById("scotland").landmassPath);
    expect(parsedBody.map.stops).toHaveLength(2);
  });

  it("blocks publishing when any locale title is missing", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const { getByLabelText, getByRole } = render(() => <JourneyEditor mode="create" />);

    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Italian Lakes" } });
    fireEvent.change(getByLabelText("Status"), { target: { value: "published" } });
    flush();

    fireEvent.click(getByRole("button", { name: "Create Journey" }));
    flush();

    expect(getByRole("alert").textContent).toContain("简体中文");
    expect(getByRole("alert").textContent).toContain("繁體中文");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("disables slug in edit mode and supports inline delete confirmation", async () => {
    const onDeleted = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const { getByLabelText, getByRole } = render(() => (
      <JourneyEditor mode="edit" initialJourney={SAMPLE_JOURNEY} onDeleted={onDeleted} />
    ));

    await waitFor(() => {
      const slugInput = getByLabelText("Slug") as HTMLInputElement;
      expect(slugInput.value).toBe("across-iberia");
      expect(slugInput.disabled).toBe(true);
    });

    fireEvent.click(getByRole("button", { name: "Delete Journey" }));
    flush();

    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys/across-iberia",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(onDeleted).toHaveBeenCalledTimes(1);
    });
  });

  it("submits coverImage and per-stop images in journey creation payload", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "algarve-retreat" } }, 201),
      );

    const { getByLabelText, getByRole } = render(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    fireEvent.input(getByLabelText("Title (EN)"), { target: { value: "Algarve Retreat" } });
    fireEvent.input(getByLabelText("Image URL"), {
      target: { value: "/api/media/algarve-cover.webp" },
    });
    flush();

    // Navigate to Step 2 and add a stop with an image
    fireEvent.click(getByRole("button", { name: "Next: Route & Map" }));
    flush();

    fireEvent.click(getByRole("button", { name: "Add Stop" }));
    flush();

    fireEvent.input(getByLabelText("Image URL"), {
      target: { value: "/api/media/algarve-stop-1.webp" },
    });
    flush();

    fireEvent.click(getByRole("button", { name: "Create Journey" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/journeys",
        expect.objectContaining({ method: "POST" }),
      );
      expect(onSaved).toHaveBeenCalledWith("algarve-retreat");
    });

    const requestInit = fetchMock.mock.calls[0]?.[1];
    const parsedBody = JSON.parse(String(requestInit?.body)) as {
      coverImage?: MediaImage | null;
      stops: { image?: MediaImage }[];
    };
    expect(parsedBody.coverImage).toEqual({ url: "/api/media/algarve-cover.webp" });
    expect(parsedBody.stops[0]?.image).toEqual({ url: "/api/media/algarve-stop-1.webp" });
  });
});

describe("InquiryList", () => {
  it("opens the inquiry linked in the notification", async () => {
    const original = window.location.href;
    try {
      window.history.replaceState(null, "", "/admin/inquiries?inquiry=inq-1");
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        jsonResponse({ inquiries: SAMPLE_INQUIRIES }),
      );
      const { getByText } = render(() => <InquiryList />);
      await waitFor(() =>
        expect(getByText("Interested in April dates for 6 golfers.")).toBeTruthy(),
      );
    } finally {
      window.history.replaceState(null, "", original);
    }
  });

  it("loads inquiries, expands detail, saves PATCH updates, and deletes with inline confirmation", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ inquiries: SAMPLE_INQUIRIES }))
      .mockResolvedValueOnce(
        jsonResponse({
          inquiry: {
            ...SAMPLE_INQUIRIES[0],
            status: "contacted",
            adminNotes: "Sent itinerary proposal.",
          },
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const { getByRole, getByLabelText, getByText, queryByText } = render(() => <InquiryList />);

    await waitFor(() => {
      expect(getByText("Claire Lin")).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: /Claire Lin/i }));
    flush();

    const statusSelect = getByLabelText("Status") as HTMLSelectElement;
    const notesInput = getByLabelText("Admin Notes") as HTMLTextAreaElement;

    fireEvent.change(statusSelect, { target: { value: "contacted" } });
    fireEvent.input(notesInput, { target: { value: "Sent itinerary proposal." } });
    fireEvent.click(getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/inquiries/inq-1",
        expect.objectContaining({ method: "PATCH" }),
      );
      expect(getByText("Inquiry updated.")).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: "Delete Inquiry" }));
    flush();
    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/inquiries/inq-1",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(queryByText("Claire Lin")).toBeNull();
    });
  });

  it("shows live status counts on filter tabs and filters client-side by status and search query", async () => {
    const multiInquiries: AdminInquiryDto[] = [
      SAMPLE_INQUIRIES[0]!,
      {
        id: "inq-2",
        name: "Marcus Weber",
        email: "marcus@golfclub.de",
        journeySlug: null,
        groupSize: "couple",
        preferredSeason: "autumn",
        message: "Looking for a private autumn itinerary in Scotland.",
        locale: "en",
        status: "contacted",
        adminNotes: "Followed up by email.",
        createdAt: "2026-12-02T11:00:00.000Z",
        updatedAt: "2026-12-02T11:30:00.000Z",
      },
      {
        id: "inq-3",
        name: "Mei-Ling Chen",
        email: "meiling@taipei.tw",
        journeySlug: "scotland-links",
        groupSize: "private-group",
        preferredSeason: "summer",
        message: "Group of 8 players.",
        locale: "zh-Hant",
        status: "archived",
        adminNotes: "Completed.",
        createdAt: "2026-12-01T08:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
    ];

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ inquiries: multiInquiries }));

    const { getByLabelText, getByRole, getByText, queryByText } = render(() => <InquiryList />);

    await waitFor(() => {
      expect(getByText("Claire Lin")).toBeTruthy();
      expect(getByText("Marcus Weber")).toBeTruthy();
      expect(getByText("Mei-Ling Chen")).toBeTruthy();
    });

    // Live count badges on filter tabs
    expect(getByRole("tab", { name: /All/ }).textContent).toContain("3");
    expect(getByRole("tab", { name: /New/ }).textContent).toContain("1");
    expect(getByRole("tab", { name: /Contacted/ }).textContent).toContain("1");
    expect(getByRole("tab", { name: /Archived/ }).textContent).toContain("1");

    // Client-side status tab filtering (does not re-fetch)
    fireEvent.click(getByRole("tab", { name: /Contacted/ }));
    flush();

    expect(queryByText("Claire Lin")).toBeNull();
    expect(getByText("Marcus Weber")).toBeTruthy();
    expect(queryByText("Mei-Ling Chen")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Switch back to All and search by name, email, and journey
    fireEvent.click(getByRole("tab", { name: /All/ }));
    flush();

    const searchInput = getByLabelText("Search inquiries") as HTMLInputElement;
    fireEvent.input(searchInput, { target: { value: "taipei.tw" } });
    flush();

    expect(queryByText("Claire Lin")).toBeNull();
    expect(queryByText("Marcus Weber")).toBeNull();
    expect(getByText("Mei-Ling Chen")).toBeTruthy();

    fireEvent.input(searchInput, { target: { value: "bespoke" } });
    flush();

    expect(getByText("Marcus Weber")).toBeTruthy();
    expect(queryByText("Mei-Ling Chen")).toBeNull();

    fireEvent.input(searchInput, { target: { value: "no-such-match" } });
    flush();

    expect(getByText("No inquiries match the current filter or search.")).toBeTruthy();

    // Clear search button restores all inquiries
    fireEvent.click(getByRole("button", { name: "Clear" }));
    flush();

    expect(searchInput.value).toBe("");
    expect(getByText("Claire Lin")).toBeTruthy();
    expect(getByText("Marcus Weber")).toBeTruthy();
    expect(getByText("Mei-Ling Chen")).toBeTruthy();
  });
});

describe("AdminDashboardPage", () => {
  it("renders journeys, duplicates a journey as a draft copy, and shows an Edit Copy link", async () => {
    const duplicatedJourney: AdminJourneyDto = {
      ...SAMPLE_JOURNEY,
      id: "journey-2",
      slug: "across-iberia-copy",
      status: "draft",
      featured: false,
      sortOrder: 2,
      title: {
        en: `${SAMPLE_JOURNEY.title.en} (Copy)`,
        "zh-Hans": `${SAMPLE_JOURNEY.title["zh-Hans"]}（副本）`,
        "zh-Hant": `${SAMPLE_JOURNEY.title["zh-Hant"]}（副本）`,
      },
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = init?.method ?? "GET";

      if (url === "/api/auth/me") {
        return jsonResponse({ user: SAMPLE_USER });
      }
      if (url === "/api/admin/journeys" && method === "GET") {
        return jsonResponse({ journeys: [SAMPLE_JOURNEY] });
      }
      if (url === "/api/admin/inquiries" && method === "GET") {
        return jsonResponse({ inquiries: SAMPLE_INQUIRIES });
      }
      if (url === "/api/admin/journeys" && method === "POST") {
        return jsonResponse({ journey: duplicatedJourney }, 201);
      }
      return new Response(null, { status: 404 });
    });

    const { getByRole, getByText } = render(() => <AdminDashboardPage />);

    await waitFor(() => {
      expect(getByText(SAMPLE_JOURNEY.title.en)).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: "Duplicate" }));

    await waitFor(() => {
      expect(getByText(/Created draft copy “across-iberia-copy”\./)).toBeTruthy();
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/admin/journeys" && init?.method === "POST",
    );
    expect(postCall).toBeDefined();

    const parsedBody = JSON.parse(String(postCall?.[1]?.body)) as {
      slug: string;
      status: string;
      featured: boolean;
      sortOrder: number;
      title: Record<string, string>;
    };
    expect(parsedBody.slug).toBe("across-iberia-copy");
    expect(parsedBody.status).toBe("draft");
    expect(parsedBody.featured).toBe(false);
    expect(parsedBody.sortOrder).toBe(2);
    expect(parsedBody.title.en).toBe(`${SAMPLE_JOURNEY.title.en} (Copy)`);
    expect(parsedBody.title["zh-Hans"]).toBe(`${SAMPLE_JOURNEY.title["zh-Hans"]}（副本）`);
    expect(parsedBody.title["zh-Hant"]).toBe(`${SAMPLE_JOURNEY.title["zh-Hant"]}（副本）`);

    const editCopyLink = getByRole("link", { name: "Edit Copy" });
    expect(editCopyLink.getAttribute("href")).toBe("/admin/journeys/across-iberia-copy");
    expect(getByText("across-iberia-copy")).toBeTruthy();
  });
});

describe("RouteMapBuilder", () => {
  it("exposes role='group' on the interactive SVG canvas and preserves pin DOM identity across consecutive keyboard nudges", () => {
    const initialStop = ACROSS_IBERIA_JOURNEY.map.stops[0];
    expect(initialStop).toBeDefined();
    if (!initialStop) {
      return;
    }

    const [mapConfig, setMapConfig] = createSignal(ACROSS_IBERIA_JOURNEY.map);
    const [selectedStopId, setSelectedStopId] = createSignal<string | null>(initialStop.stopId);

    const { getByRole, queryByRole } = render(() => (
      <RouteMapBuilder
        mapConfig={mapConfig()}
        stops={ACROSS_IBERIA_JOURNEY.stops}
        activeLocale="en"
        selectedStopId={selectedStopId()}
        onSelectStop={(id) => setSelectedStopId(id)}
        onChangeMapConfig={(next) => setMapConfig(next)}
      />
    ));

    const canvas = getByRole("group", { name: "Interactive route map builder canvas" });
    expect(canvas.tagName.toLowerCase()).toBe("svg");
    expect(queryByRole("img", { name: "Interactive route map builder canvas" })).toBeNull();

    const pinBefore = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinBefore).toBeTruthy();
    if (!pinBefore) {
      return;
    }

    (pinBefore as unknown as HTMLElement).focus();
    expect(document.activeElement).toBe(pinBefore);

    // Nudge right (+10 x), then down (+10 y), then fine nudge right (+2 x with Shift)
    fireEvent.keyDown(pinBefore, { key: "ArrowRight" });
    flush();

    const pinAfterFirst = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinAfterFirst).toBe(pinBefore);
    expect(document.activeElement).toBe(pinBefore);
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y);

    fireEvent.keyDown(pinBefore, { key: "ArrowDown" });
    flush();

    const pinAfterSecond = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinAfterSecond).toBe(pinBefore);
    expect(document.activeElement).toBe(pinBefore);
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);

    fireEvent.keyDown(pinBefore, { key: "ArrowRight", shiftKey: true });
    flush();

    const pinAfterThird = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinAfterThird).toBe(pinBefore);
    expect(document.activeElement).toBe(pinBefore);
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 12);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);
    expect(pinBefore.getAttribute("aria-label")).toContain(
      `(${initialStop.x + 12}, ${initialStop.y + 10})`,
    );
  });

  it("nudges the selected stop with touch-friendly directional inspector buttons and keeps the route curve in sync", () => {
    const initialStop = ACROSS_IBERIA_JOURNEY.map.stops[0];
    expect(initialStop).toBeDefined();
    if (!initialStop) {
      return;
    }

    const [mapConfig, setMapConfig] = createSignal(ACROSS_IBERIA_JOURNEY.map);
    const [selectedStopId, setSelectedStopId] = createSignal<string | null>(initialStop.stopId);

    const { getByRole } = render(() => (
      <RouteMapBuilder
        mapConfig={mapConfig()}
        stops={ACROSS_IBERIA_JOURNEY.stops}
        activeLocale="en"
        selectedStopId={selectedStopId()}
        onSelectStop={(id) => setSelectedStopId(id)}
        onChangeMapConfig={(next) => setMapConfig(next)}
      />
    ));

    const canvas = getByRole("group", { name: "Interactive route map builder canvas" });
    const hitTarget = canvas.querySelector(
      `a[href="#stop-card-${initialStop.stopId}"] circle[fill="transparent"]`,
    );
    expect(hitTarget?.getAttribute("r")).toBe("34");

    const initialCurve = mapConfig().routeCurvePath;

    fireEvent.click(getByRole("button", { name: "Move stop right" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y);
    expect(mapConfig().routeCurvePath).not.toBe(initialCurve);

    fireEvent.click(getByRole("button", { name: "Move stop down" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);

    fireEvent.click(getByRole("button", { name: "Move stop left" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);

    fireEvent.click(getByRole("button", { name: "Move stop up" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y);
    expect(mapConfig().routeCurvePath).toContain(`M ${initialStop.x} ${initialStop.y}`);
  });
});

const SAMPLE_ASSET_1: AdminMediaAssetDto = {
  key: "comporta-dunes-1.webp",
  url: "/api/media/comporta-dunes-1.webp",
  contentType: "image/webp",
  size: 131072,
  uploadedAt: "2026-12-03T10:00:00.000Z",
  originalName: "comporta-dunes.webp",
};

const SAMPLE_ASSET_2: AdminMediaAssetDto = {
  key: "valencia-club-2.jpg",
  url: "/api/media/valencia-club-2.jpg",
  contentType: "image/jpeg",
  size: 245760,
  uploadedAt: "2026-12-03T11:00:00.000Z",
  originalName: "valencia-club.jpg",
};

const SAMPLE_SITE_SLOTS: AdminSiteMediaSlotDto[] = [
  {
    slot: "home.hero",
    group: "home",
    label: "Home Hero",
    description: "Full-bleed opening photograph on the homepage.",
    image: { url: "/images/hero-iberia-golf.webp" },
    defaultImage: { url: "/images/hero-iberia-golf.webp" },
    isCustomized: false,
  },
  {
    slot: "about.editorial",
    group: "about",
    label: "About — Editorial Feature",
    description: "Editorial feature photograph on the About page.",
    image: { url: "/api/media/comporta-dunes-1.webp", key: "comporta-dunes-1.webp" },
    defaultImage: { url: "/images/iberia-sotogrande-courtyard.webp" },
    isCustomized: true,
    updatedAt: "2026-12-03T12:00:00.000Z",
  },
];

describe("ImageUploadField", () => {
  it("uploads an image, picks from library, and removes the selected image", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = init?.method ?? "GET";

      if (url === "/api/admin/media" && method === "POST") {
        return jsonResponse({ asset: SAMPLE_ASSET_1 }, 201);
      }
      if (url === "/api/admin/media" && method === "GET") {
        return jsonResponse({ assets: [SAMPLE_ASSET_1, SAMPLE_ASSET_2] });
      }
      return new Response(null, { status: 404 });
    });

    const [image, setImage] = createSignal<MediaImage | undefined>(undefined);

    const { getByLabelText, getByRole, getByText } = render(() => (
      <ImageUploadField
        label="Cover Image"
        value={image()}
        onChange={setImage}
        fallbackPreviewUrl="/images/hero-iberia-golf.webp"
        allowAltText
      />
    ));

    expect(getByText("Default preview")).toBeTruthy();

    // Direct upload
    const fileInput = getByLabelText("Upload Cover Image") as HTMLInputElement;
    const file = new File(["binary"], "comporta-dunes.webp", { type: "image/webp" });
    Object.defineProperty(fileInput, "files", { value: [file], configurable: true });
    fireEvent.change(fileInput);

    await waitFor(() => {
      expect(image()).toEqual({
        url: "/api/media/comporta-dunes-1.webp",
        key: "comporta-dunes-1.webp",
      });
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/media",
      expect.objectContaining({ method: "POST" }),
    );

    // Choose from Library
    fireEvent.click(getByRole("button", { name: "Choose from Library" }));

    await waitFor(() => {
      expect(getByText("valencia-club.jpg")).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: /valencia-club\.jpg/i }));
    flush();

    expect(image()).toEqual({
      url: "/api/media/valencia-club-2.jpg",
      key: "valencia-club-2.jpg",
    });

    // Remove image
    fireEvent.click(getByRole("button", { name: "Remove" }));
    flush();

    expect(image()).toBeUndefined();
    expect(getByText("Default preview")).toBeTruthy();
  });
});

describe("MediaManager", () => {
  it("loads site media slots and R2 library, saves/resets slots, and uploads/deletes library assets", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = init?.method ?? "GET";

      if (url === "/api/admin/site-media" && method === "GET") {
        return jsonResponse({ slots: SAMPLE_SITE_SLOTS });
      }
      if (url === "/api/admin/media" && method === "GET") {
        return jsonResponse({ assets: [SAMPLE_ASSET_1] });
      }
      if (url === "/api/admin/site-media/home.hero" && method === "PUT") {
        return jsonResponse({
          slot: {
            ...SAMPLE_SITE_SLOTS[0],
            image: { url: "/api/media/valencia-club-2.jpg" },
            isCustomized: true,
          },
        });
      }
      if (url === "/api/admin/site-media/about.editorial" && method === "DELETE") {
        return jsonResponse({
          slot: {
            ...SAMPLE_SITE_SLOTS[1],
            image: SAMPLE_SITE_SLOTS[1]!.defaultImage,
            isCustomized: false,
          },
        });
      }
      if (url === "/api/admin/media" && method === "POST") {
        return jsonResponse({ asset: SAMPLE_ASSET_2 }, 201);
      }
      if (url === "/api/admin/media/comporta-dunes-1.webp" && method === "DELETE") {
        return jsonResponse({ deleted: true, key: "comporta-dunes-1.webp" });
      }
      return new Response(null, { status: 404 });
    });

    const { getAllByRole, getByLabelText, getByRole, getByText, queryByText } = render(() => (
      <MediaManager />
    ));

    await waitFor(() => {
      expect(getByRole("heading", { level: 4, name: "Home Hero" })).toBeTruthy();
      expect(getByText("comporta-dunes.webp")).toBeTruthy();
    });

    // Save Home Hero slot
    const saveButtons = getAllByRole("button", { name: "Save Slot" });
    fireEvent.click(saveButtons[0]!);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/site-media/home.hero",
        expect.objectContaining({ method: "PUT" }),
      );
      expect(getByText("Slot image saved.")).toBeTruthy();
    });

    // Reset About Editorial slot (both Home Hero and About Editorial are now customized)
    const resetButtons = getAllByRole("button", { name: "Reset to Default" });
    expect(resetButtons).toHaveLength(2);
    fireEvent.click(resetButtons[1]!);
    flush();

    fireEvent.click(getByRole("button", { name: "Confirm Reset" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/site-media/about.editorial",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(getByText("Slot reset to default image.")).toBeTruthy();
    });

    // Upload new asset to Media Library
    const libraryInput = getByLabelText("Upload image to media library") as HTMLInputElement;
    const file = new File(["binary"], "valencia-club.jpg", { type: "image/jpeg" });
    Object.defineProperty(libraryInput, "files", { value: [file], configurable: true });
    fireEvent.change(libraryInput);

    await waitFor(() => {
      expect(getByText("valencia-club.jpg")).toBeTruthy();
    });

    // Delete original asset with inline confirmation
    const deleteButtons = getAllByRole("button", { name: "Delete" });
    fireEvent.click(deleteButtons[1]!);
    flush();

    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/media/comporta-dunes-1.webp",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(queryByText("comporta-dunes.webp")).toBeNull();
    });
  });
});
