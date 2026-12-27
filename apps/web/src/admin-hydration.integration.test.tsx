import { waitFor } from "@solidjs/testing-library";
import { afterAll, afterEach, assert, beforeAll, describe, expect, it, vi } from "vitest";
import {
  jsonResponse,
  SAMPLE_INQUIRIES,
  SAMPLE_JOURNEY,
  SAMPLE_USER,
} from "./components/admin/admin-test-fixtures";
import { startHydrationServer } from "./hydration-test-server";

const user = { ...SAMPLE_USER, name: "Christoph </script><b>Stach" };

const ADMIN_PAGES = [
  ["/admin", "Dashboard & Journeys"],
  ["/admin/media", "Media & Images"],
  ["/admin/inquiries", "Private Inquiries"],
  ["/admin/inquiries?status=new&q=claire&inquiry=inq-1", "Private Inquiries"],
  ["/admin/journeys/new", "New Journey"],
  ["/admin/journeys/new?step=route&lang=zh-Hans", "New Journey"],
  ["/admin/journeys/new?step=inclusions", "New Journey"],
  ["/admin/journeys/new?step=publish&lang=zh-Hant", "New Journey"],
  ["/admin/journeys/across-iberia?step=route", "Edit Journey"],
] as const;

const OPEN_PAGES = ["/", "/journeys", "/about", "/admin/login"];

let server: Awaited<ReturnType<typeof startHydrationServer>>;
const pages = new Map<string, string>();
let leave: (() => void) | undefined;

const confirmsUser = async () => Response.json({ user });

function sentPage(path: string): string {
  const html = pages.get(path);
  assert(html);
  return html;
}

/** Answers the browser's own requests, and returns those for the session. */
function stubApi() {
  const sessionRequests: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : input.toString();
    if (url === "/api/auth/me") {
      sessionRequests.push(url);
      return jsonResponse({ user });
    }
    if (url === "/api/admin/journeys") return jsonResponse({ journeys: [SAMPLE_JOURNEY] });
    if (url.startsWith("/api/admin/journeys/")) return jsonResponse({ journey: SAMPLE_JOURNEY });
    if (url === "/api/admin/inquiries") return jsonResponse({ inquiries: SAMPLE_INQUIRIES });
    return jsonResponse({ error: "Unavailable" }, 503);
  });
  return sessionRequests;
}

function collectProblems() {
  const problems: string[] = [];
  const collect = (...parts: unknown[]) => {
    problems.push(parts.map(String).join(" "));
  };
  vi.spyOn(console, "warn").mockImplementation(collect);
  vi.spyOn(console, "error").mockImplementation(collect);
  return problems;
}

beforeAll(async () => {
  server = await startHydrationServer();
  // Everything is rendered first, because the browser copy of Solid would disturb the server's.
  for (const path of [...ADMIN_PAGES.map(([address]) => address), ...OPEN_PAGES]) {
    // oxlint-disable-next-line no-await-in-loop -- The pages share one server.
    const response = await server.request(path, confirmsUser);
    expect(response.status).toBe(200);
    if (path.startsWith("/admin")) expect(response.headers.get("Cache-Control")).toBe("no-store");
    // oxlint-disable-next-line no-await-in-loop -- As above.
    pages.set(path, await response.text());
  }
}, 30_000);

afterEach(() => {
  leave?.();
  leave = undefined;
});

afterAll(() => server.close());

// The first page also compiles the browser scripts.
describe("admin pages from server to browser", { timeout: 30_000 }, () => {
  it.each(ADMIN_PAGES)("%s arrives complete and hydrates as it was sent", async (path, heading) => {
    const html = sentPage(path);
    const sent = new DOMParser().parseFromString(html, "text/html");
    expect(sent.querySelectorAll(".admin-nav a")).toHaveLength(5);
    expect(sent.querySelector(".admin-user-pill__name")?.textContent).toBe(user.name);
    expect(sent.querySelector(".admin-user-pill__email")?.textContent).toBe(user.email);
    expect(Array.from(sent.querySelectorAll("h1"), (h1) => h1.textContent)).toEqual([heading]);

    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const sessionRequests = stubApi();
    const problems = collectProblems();
    let menu: Element | null = null;
    leave = await server.hydrate(path, html, () => {
      menu = document.querySelector(".admin-nav");
    });
    await waitFor(() => expect(document.title).toContain("Admin"));
    await waitFor(() => expect(document.querySelector("form[inert]")).toBeNull());

    expect(problems).toEqual([]);
    expect(document.querySelector(".admin-nav")).toBe(menu);
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(document.activeElement).toBe(document.body);
    expect(sessionRequests).toEqual([]);
  });

  it("keeps the new journey form out of reach until the scripts run", () => {
    const sent = new DOMParser().parseFromString(sentPage("/admin/journeys/new"), "text/html");
    expect(sent.querySelector("form")?.hasAttribute("inert")).toBe(true);
  });

  it("asks the API before hydration when the embedded administrator is unreadable", async () => {
    const html = sentPage("/admin/media");
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const sessionRequests = stubApi();
    const problems = collectProblems();
    leave = await server.hydrate("/admin/media", html, () => {
      const embedded = document.getElementById("admin-user");
      assert(embedded);
      embedded.textContent = "{";
    });
    await waitFor(() => expect(document.title).toContain("Admin"));
    expect(sessionRequests).toHaveLength(1);
    expect(problems).toEqual([]);
    expect(document.querySelector(".admin-user-pill__email")?.textContent).toBe(user.email);
  });

  it("embeds the administrator safely, and only in uncached admin pages", () => {
    const html = sentPage("/admin");
    expect(html).not.toContain(user.name);
    const embedded = new DOMParser()
      .parseFromString(html, "text/html")
      .getElementById("admin-user");
    expect(JSON.parse(embedded?.textContent ?? "")).toEqual(user);

    for (const path of OPEN_PAGES) {
      expect(sentPage(path)).not.toContain("admin-user");
      expect(sentPage(path)).not.toContain(user.email);
    }
  });
});
