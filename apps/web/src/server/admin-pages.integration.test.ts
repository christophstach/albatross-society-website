import { beforeEach, describe, expect, it, vi } from "vitest";
import { protectAdminPages } from "./admin-pages.ts";
import { apiEvent } from "./api-event.mock.ts";
import type { ApiBinding } from "./env.ts";

const origin = "https://example.com";
const user = { id: "user-1", email: "admin@example.com", name: "Editor", avatarUrl: null };
const api = vi.fn<ApiBinding["fetch"]>();
const render = vi.fn(async () => new Response("rendered"));

let event: ReturnType<typeof apiEvent>;

function page(path: string, init: RequestInit = {}, binding: ApiBinding["fetch"] | null = api) {
  event = apiEvent(new Request(origin + path, init), binding ?? undefined);
  return protectAdminPages(event, render);
}

const refuse = (status: number) =>
  api.mockImplementation(async () => Response.json({ error: "Refused" }, { status }));

beforeEach(() => {
  vi.clearAllMocks();
  api.mockResolvedValue(Response.json({ user }));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("admin page protection", () => {
  it("renders for an administrator whose session the API confirms", async () => {
    const response = await page("/admin", { headers: { Cookie: "session_token=abc" } });
    expect(await response.text()).toBe("rendered");
    expect(event.locals.adminUser).toEqual(user);
    const request = api.mock.calls[0]?.[0];
    expect(request?.url).toBe(origin + "/api/auth/me");
    expect(request?.headers.get("Cookie")).toBe("session_token=abc");
  });

  it("sends visitors without a session to sign-in and keeps the requested inquiry", async () => {
    refuse(401);
    const redirects = [
      ["/admin", "/admin/login"],
      ["/admin/journeys/", "/admin/login"],
      ["/ADMIN/media", "/admin/login"],
      ["/admin/inquiries?inquiry=inq-1", "/admin/login?inquiry=inq-1"],
      ["/admin/inquiries?inquiry=//example.org", "/admin/login"],
    ];
    for (const [path = "", location] of redirects) {
      // oxlint-disable-next-line no-await-in-loop -- The pages share one stand-in API.
      const response = await page(path);
      expect([path, response.status]).toEqual([path, 303]);
      expect(event.locals).not.toHaveProperty("adminUser");
      expect(response.headers.get("Location")).toBe(location);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
    }
    expect(render).not.toHaveBeenCalled();
  });

  it("denies a removed administrator", async () => {
    refuse(403);
    expect((await page("/admin")).headers.get("Location")).toBe("/admin/login?error=unauthorized");
    expect(event.locals).not.toHaveProperty("adminUser");
    expect(render).not.toHaveBeenCalled();
  });

  it("denies access when the API cannot confirm the session", async () => {
    const answers: readonly (() => Promise<Response>)[] = [
      async () => Response.json({ error: "Session unavailable" }, { status: 503 }),
      async () => new Response(null, { status: 500 }),
      async () => {
        throw new Error("down");
      },
      async () => Response.json({}),
      async () => Response.json({ user: { email: "admin@example.com" } }),
      async () => new Response("<html>"),
    ];
    for (const answer of answers) {
      api.mockImplementation(answer);
      // oxlint-disable-next-line no-await-in-loop -- The stand-in API answers each page differently.
      const response = await page("/admin");
      expect(response.headers.get("Location")).toBe("/admin/login?error=not_configured");
      expect(event.locals).not.toHaveProperty("adminUser");
    }
    const unbound = await page("/admin", {}, null);
    expect(unbound.headers.get("Location")).toBe("/admin/login?error=not_configured");
    expect(render).not.toHaveBeenCalled();
  });

  it("denies form submissions from another site without asking the API", async () => {
    const response = await page("/admin", {
      method: "POST",
      headers: { Origin: "https://other.example.com" },
    });
    expect(response.headers.get("Location")).toBe("/admin/login?error=unauthorized");
    expect(api).not.toHaveBeenCalled();
  });

  it("leaves the sign-in page and public pages open", async () => {
    await page("/admin/login");
    expect(event.locals).not.toHaveProperty("adminUser");
    await page("/");
    await page("/administration");
    expect(render).toHaveBeenCalledTimes(3);
    expect(api).not.toHaveBeenCalled();
  });
});
