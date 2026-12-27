import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../../i18n";
import AdminLoginPage from "./AdminLoginPage";

describe("AdminLoginPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it.each([
    ["unauthorized", "does not have admin access"],
    ["access_denied", "Google sign-in was cancelled"],
    ["not_configured", "temporarily unavailable"],
    ["too_many", "Too many sign-in attempts"],
    ["unknown-error", "Unable to sign in"],
  ])("explains the %s callback error", (error, message) => {
    window.history.replaceState(null, "", "/admin/login?error=" + error);
    const { getByRole } = render(() => <AdminLoginPage />);
    expect(getByRole("alert").textContent).toContain(message);
    expect(getByRole("button", { name: "Sign in with Google" }).hasAttribute("disabled")).toBe(
      false,
    );
  });

  it("opens Google's account selection page after starting sign-in", async () => {
    const url = "https://accounts.google.com/o/oauth2/v2/auth";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ url }));
    const { getByRole } = render(() => <AdminLoginPage />);
    const button = getByRole("button", { name: "Sign in with Google" });
    const replace = vi.fn();
    vi.stubGlobal(
      "window",
      Object.create(window, { location: { value: { replace, search: "" } } }),
    );
    fireEvent.click(button);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(url));
  });

  it.each([
    [429, "Too many sign-in attempts"],
    [503, "temporarily unavailable"],
    [500, "Unable to sign in"],
    [200, "Unable to sign in"],
  ])("handles failed or unsafe sign-in responses (%i)", async (status, message) => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        Response.json(
          { url: "https://accounts.google.com.example.org", error: "Private details" },
          { status },
        ),
      );
    const { getByRole } = render(() => <AdminLoginPage />);
    const button = getByRole("button", { name: "Sign in with Google" });
    fireEvent.click(button);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/sign-in/google",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
        redirect: "error",
      }),
    );
    await waitFor(() => {
      expect(getByRole("alert").textContent).toContain(message);
      expect(getByRole("alert").textContent).not.toContain("Private details");
      expect(button.hasAttribute("disabled")).toBe(false);
    });
  });

  it("renders a single h1, Google sign-in button, and noindex/nofollow metadata", async () => {
    const { container, getAllByRole, getByRole } = render(() => (
      <I18nProvider locale="en">
        <AdminLoginPage />
      </I18nProvider>
    ));

    expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(getByRole("heading", { level: 1, name: "Admin Sign In" })).toBeTruthy();

    expect(getAllByRole("button")).toHaveLength(1);
    expect(container.querySelector("input")).toBeNull();
    expect(getByRole("button", { name: "Sign in with Google" }).hasAttribute("disabled")).toBe(
      false,
    );

    const backLink = getByRole("link", { name: "Return to Albatross Society" });
    expect(backLink.getAttribute("href")).toBe("/");

    await waitFor(() => {
      expect(document.title).toBe("Admin Sign In | Albatross Society");
      const robots = document.head.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute("content")).toBe("noindex, nofollow");
    });
  });
});
