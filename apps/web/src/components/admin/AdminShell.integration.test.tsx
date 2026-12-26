import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { jsonResponse, SAMPLE_USER } from "./admin-test-fixtures";
import { AdminShell } from "./AdminShell";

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
