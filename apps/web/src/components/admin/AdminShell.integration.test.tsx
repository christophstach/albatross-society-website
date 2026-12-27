import { fireEvent, waitFor } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import type { AdminSession } from "../../lib/admin-session.ts";
import { renderWithRouter } from "../../router-test-utils";
import { jsonResponse, SAMPLE_USER } from "./admin-test-fixtures";
import { AdminShell } from "./AdminShell";

function renderShell(session: AdminSession = SAMPLE_USER, url = "/admin") {
  return renderWithRouter(
    () => (
      <AdminShell session={session}>
        <h1>Page</h1>
      </AdminShell>
    ),
    url,
  );
}

/** Replaces the parts of `window.location` that leave the page, which jsdom can't do. */
function stubLocation() {
  const replace = vi.fn();
  const location = { replace, search: "", pathname: "/admin", href: window.location.href };
  vi.stubGlobal("window", Object.create(window, { location: { value: location } }));
  return replace;
}

describe("AdminShell", () => {
  it("shows the menu, the administrator, and the page at once, without a request", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { getByRole, getByText } = renderShell();

    expect(getByRole("heading", { level: 1, name: "Page" })).toBeTruthy();
    expect(getByText("Christoph Stach")).toBeTruthy();
    expect(getByText("admin@albatross-society.com")).toBeTruthy();
    for (const [name, href] of [
      ["Dashboard & Journeys", "/admin"],
      ["New Journey", "/admin/journeys/new"],
      ["Media", "/admin/media"],
      ["Inquiries", "/admin/inquiries"],
      ["View Site", "/"],
    ] as const) {
      expect(getByRole("link", { name }).getAttribute("href")).toBe(href);
    }
    expect(getByRole("link", { name: "View Site" }).getAttribute("target")).toBe("_blank");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["/admin", "Dashboard & Journeys"],
    ["/admin/journeys/across-iberia?step=route", "Dashboard & Journeys"],
    ["/admin/journeys/new?step=route", "New Journey"],
    ["/admin/media", "Media"],
    ["/admin/inquiries?status=new", "Inquiries"],
  ])("marks the current menu item at %s", (url, name) => {
    const { getByRole } = renderShell(SAMPLE_USER, url);
    const current = getByRole("navigation").querySelectorAll('[aria-current="page"]');
    expect(Array.from(current, (link) => link.textContent)).toEqual([name]);
  });

  it("offers Retry when the session could not be confirmed", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ error: "Session unavailable" }, 503))
      .mockResolvedValueOnce(jsonResponse({ user: SAMPLE_USER }));
    const { getByRole, findByRole } = renderShell("unavailable");
    expect(getByRole("alert").textContent).toContain("Unable to verify your admin session.");

    fireEvent.click(getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(getByRole("button").hasAttribute("disabled")).toBe(true));
    await waitFor(() => expect(getByRole("button").hasAttribute("disabled")).toBe(false));
    fireEvent.click(getByRole("button", { name: "Retry" }));
    expect(await findByRole("heading", { name: "Page" })).toBeTruthy();
  });

  it("says that sign-in is opening when the session was refused", () => {
    const { getByText, queryByRole } = renderShell("refused");
    expect(getByText("Redirecting to admin sign-in…")).toBeTruthy();
    expect(queryByRole("navigation")).toBeNull();
  });

  it.each([
    [401, "/admin/login"],
    [403, "/admin/login?error=unauthorized"],
  ])("opens sign-in when a recheck answers %i", async (status, address) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(jsonResponse({ error: "No" }, status));
    const { router } = renderShell();
    const replace = stubLocation();
    void router.navigate({ to: "/admin/media" });
    await waitFor(() => expect(replace).toHaveBeenCalledWith(address));
  });

  it("keeps the page while a recheck runs, and when it fails", async () => {
    const answer = Promise.withResolvers<Response>();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockReturnValueOnce(answer.promise);
    const { router, getByRole, queryByRole } = renderShell();
    void router.navigate({ to: "/admin/media" });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(getByRole("heading", { name: "Page" })).toBeTruthy();
    answer.reject(new TypeError("offline"));
    await expect(answer.promise).rejects.toThrow("offline");
    expect(getByRole("heading", { name: "Page" })).toBeTruthy();
    expect(queryByRole("alert")).toBeNull();
  });

  it("drops an unfinished recheck at the next move, and ignores the query", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockReturnValue(Promise.withResolvers<Response>().promise);
    const { router } = renderShell();
    void router.navigate({ to: "/admin/inquiries" });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    void router.navigate({ href: "/admin/inquiries?status=new" });
    await waitFor(() => expect(router.state.location.searchStr).toBe("?status=new"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);

    void router.navigate({ to: "/admin/media" });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it("shows a retryable error when sign-out fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(jsonResponse({ ok: false }, 503));
    const { getByRole } = renderShell();
    const button = getByRole("button", { name: "Sign Out" });
    fireEvent.click(button);
    await waitFor(() => {
      expect(getByRole("alert").textContent).toContain("Unable to confirm sign-out");
      expect(button.hasAttribute("disabled")).toBe(false);
    });
  });

  it("posts to /api/auth/logout on Sign Out", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ ok: true, logoutUrl: "/admin/login" }));
    const { getByRole, getByText } = renderShell();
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
