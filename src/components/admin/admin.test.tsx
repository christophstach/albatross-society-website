import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../../content/journeys/across-iberia";
import { AdminShell } from "./AdminShell";
import { InquiryList } from "./InquiryList";
import { JourneyEditor } from "./JourneyEditor";
import type { AdminInquiryDto, AdminJourneyDto, AdminUserDto } from "./types";

const SAMPLE_USER: AdminUserDto = {
  id: "user-1",
  email: "admin@albatross-society.org",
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
    expect(getByText("admin@albatross-society.org")).toBeTruthy();
    expect(getByRole("link", { name: "Dashboard & Journeys" }).getAttribute("href")).toBe("/admin");
    expect(getByRole("link", { name: "New Journey" }).getAttribute("href")).toBe(
      "/admin/journeys/new",
    );
    expect(getByRole("link", { name: "Inquiries" }).getAttribute("href")).toBe("/admin/inquiries");
    expect(getByRole("link", { name: "View Site" }).getAttribute("href")).toBe("/");
  });

  it("shows redirecting state on 401 from /api/auth/me", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(null, { status: 401 }));

    const { getByText } = render(() => (
      <AdminShell>
        <h1>Protected</h1>
      </AdminShell>
    ));

    await waitFor(() => {
      expect(getByText("Redirecting to admin sign-in…")).toBeTruthy();
    });
  });

  it("posts to /api/auth/logout on Sign Out", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ user: SAMPLE_USER }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, logoutUrl: "/cdn-cgi/access/logout" }));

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
  it("switches locale tabs, edits repeatable stops/inclusions, validates map JSON, and creates a journey", async () => {
    const onSaved = vi.fn();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ journey: { ...SAMPLE_JOURNEY, slug: "scotland-links" } }, 201),
      );

    const { getByLabelText, getByRole, getByText } = render(() => (
      <JourneyEditor mode="create" onSaved={onSaved} />
    ));

    const slugInput = getByLabelText("Slug") as HTMLInputElement;
    expect(slugInput.disabled).toBe(false);
    fireEvent.input(slugInput, { target: { value: "scotland-links" } });
    flush();

    const titleEn = getByLabelText("Title (EN)") as HTMLInputElement;
    fireEvent.input(titleEn, { target: { value: "Scotland Links" } });
    flush();

    fireEvent.click(getByRole("tab", { name: "简体中文" }));
    flush();

    const titleZhHans = getByLabelText("Title (简体中文)") as HTMLInputElement;
    expect(titleZhHans.value).toBe("");
    fireEvent.input(titleZhHans, { target: { value: "苏格兰林克斯" } });
    flush();

    fireEvent.click(getByRole("button", { name: "Add Stop" }));
    fireEvent.click(getByRole("button", { name: "Add Inclusion" }));
    flush();

    expect(getByText("Route Stops (1)")).toBeTruthy();
    expect(getByText("Inclusions (1)")).toBeTruthy();

    const mapTextarea = getByLabelText("JourneyMapConfig JSON") as HTMLTextAreaElement;
    const validJson = mapTextarea.value;
    fireEvent.input(mapTextarea, { target: { value: "{invalid json" } });
    flush();

    expect(getByRole("alert").textContent).toContain("Invalid JSON");

    fireEvent.input(mapTextarea, { target: { value: validJson } });
    flush();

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
      title: Record<string, string>;
      stops: unknown[];
      inclusions: unknown[];
    };
    expect(parsedBody.slug).toBe("scotland-links");
    expect(parsedBody.title.en).toBe("Scotland Links");
    expect(parsedBody.title["zh-Hans"]).toBe("苏格兰林克斯");
    expect(parsedBody.stops).toHaveLength(1);
    expect(parsedBody.inclusions).toHaveLength(1);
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
});

describe("InquiryList", () => {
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
});
