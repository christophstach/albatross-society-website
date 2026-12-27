import { fireEvent, waitFor } from "@solidjs/testing-library";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  jsonResponse,
  SAMPLE_ASSET_1,
  SAMPLE_INQUIRIES,
  SAMPLE_JOURNEY,
  SAMPLE_SITE_SLOTS,
  SAMPLE_USER,
} from "../../components/admin/admin-test-fixtures";
import { embedAdmin, openSite } from "../../router-test-utils";

const SECOND_JOURNEY = {
  ...SAMPLE_JOURNEY,
  id: "journey-2",
  slug: "douro-valley",
  title: { ...SAMPLE_JOURNEY.title, en: "Douro Valley" },
};

/** Journeys that the API fails to return. */
const unavailable = new Set<string>();

beforeEach(() => {
  unavailable.clear();
  embedAdmin(SAMPLE_USER);
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : input.toString();
    if (url === "/api/auth/me") return jsonResponse({ user: SAMPLE_USER });
    if (url === "/api/admin/inquiries") return jsonResponse({ inquiries: SAMPLE_INQUIRIES });
    if (url === "/api/admin/journeys") {
      return jsonResponse({ journeys: [SAMPLE_JOURNEY, SECOND_JOURNEY] });
    }
    if (url === "/api/admin/media") return jsonResponse({ assets: [SAMPLE_ASSET_1] });
    if (url === "/api/admin/site-media") return jsonResponse({ slots: SAMPLE_SITE_SLOTS });
    const journey = [SAMPLE_JOURNEY, SECOND_JOURNEY].find(({ slug }) => url.endsWith(`/${slug}`));
    return journey && !unavailable.has(journey.slug)
      ? jsonResponse({ journey })
      : jsonResponse({ error: "Unavailable" }, 503);
  });
});

describe("moving between admin pages", () => {
  it("keeps the menu, and changes the address, title, heading, current item, and focus", async () => {
    const { getByRole, findByRole, getAllByRole } = await openSite("/admin");
    const menu = getByRole("navigation", { name: "Admin navigation" });
    await waitFor(() => expect(document.title).toContain("Admin Dashboard"));
    expect(document.activeElement).toBe(document.body);

    for (const [link, path, title, heading] of [
      ["Media", "/admin/media", "Media & Images", "Media & Images"],
      ["Inquiries", "/admin/inquiries", "Inquiries", "Private Inquiries"],
      ["New Journey", "/admin/journeys/new", "New Journey", "New Journey"],
      ["Dashboard & Journeys", "/admin", "Admin Dashboard", "Dashboard & Journeys"],
    ] as const) {
      const item = getAllByRole("link", { name: link }).find((element) => menu.contains(element));
      fireEvent.click(item ?? menu);
      // oxlint-disable-next-line no-await-in-loop -- Each move starts where the last one ended.
      await findByRole("heading", { level: 1, name: heading });
      // oxlint-disable-next-line no-await-in-loop -- As above.
      await waitFor(() => expect(document.activeElement?.id).toBe("main-content"));
      expect(window.location.pathname).toBe(path);
      expect(document.title).toContain(title);
      expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(getByRole("navigation", { name: "Admin navigation" })).toBe(menu);
      expect(menu.querySelector('[aria-current="page"]')?.textContent).toBe(link);
    }
  });

  it("leaves a click with a modifier key to the browser", async () => {
    const { getByRole } = await openSite("/admin");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    // jsdom would try to follow the link once the router left it alone.
    let handled: boolean | undefined;
    const observe = (event: Event) => {
      handled = event.defaultPrevented;
      event.preventDefault();
    };
    window.addEventListener("click", observe, { once: true });
    getByRole("link", { name: "Media" }).dispatchEvent(click);
    expect(handled).toBe(false);
    expect(window.location.pathname).toBe("/admin");
  });

  it("shows nothing of one journey in the next, even when that one fails to load", async () => {
    const { findByLabelText, findByRole, getByLabelText, queryByLabelText, router } =
      await openSite("/admin/journeys/across-iberia");
    await findByLabelText("Slug");
    await waitFor(() => expect(getByLabelText("Slug")).toHaveProperty("value", "across-iberia"));

    await router.navigate({ to: "/admin/journeys/$slug", params: { slug: "douro-valley" } });
    await findByLabelText("Slug");
    await waitFor(() => expect(getByLabelText("Slug")).toHaveProperty("value", "douro-valley"));
    expect(getByLabelText("Title (EN)")).toHaveProperty("value", "Douro Valley");

    unavailable.add("across-iberia");
    await router.navigate({ to: "/admin/journeys/$slug", params: { slug: "across-iberia" } });
    await findByRole("alert");
    expect(queryByLabelText("Slug")).toBeNull();
  });
});

describe("admin accessibility", () => {
  it.each([
    ["/admin", "Across Iberia"],
    ["/admin/media", SAMPLE_ASSET_1.originalName],
    ["/admin/inquiries?inquiry=inq-1", "Interested in April dates"],
    ["/admin/journeys/new", "Create Journey"],
    ["/admin/journeys/new?step=route", "Route Stops"],
    ["/admin/journeys/new?step=inclusions", "Step 3"],
    ["/admin/journeys/across-iberia?step=publish", "Translation Readiness"],
  ])("%s has zero axe violations", async (url, content) => {
    await openSite(url);
    await waitFor(() => expect(document.body.textContent).toContain(content));
    const { violations } = await axe.run(document.body, {
      rules: {
        // jsdom does not compute CSS paint / canvas for contrast checks.
        "color-contrast": { enabled: false },
      },
    });
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  });
});
