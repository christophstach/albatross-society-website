import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys/index.ts";
import middlewares from "../middleware.ts";
import { apiEvent } from "./api-event.mock.ts";
import { forwardApiRequests, loadPublicJourneys } from "./api.ts";
import type { ApiBinding } from "./env.ts";

const origin = "https://albatross-society.com";
const page = async () => new Response("page");
const down = async () => {
  throw new Error("private details");
};

beforeEach(() => {
  vi.restoreAllMocks();
});

/** Sends a request through every middleware, as the website does. */
function visit(request: Request, api?: ApiBinding["fetch"]) {
  const event = apiEvent(request, api);
  const run = (index: number): Promise<Response> => {
    const middleware = middlewares[index];
    return middleware
      ? Promise.resolve(middleware(event, () => run(index + 1)))
      : Promise.resolve(new Response("page", { headers: { "Content-Type": "text/html" } }));
  };
  return { event, response: run(0) };
}

describe("requests for the private API", () => {
  it("arrive with their address, method, body, cookies and client address", async () => {
    const bytes = new Uint8Array([0, 255, 10, 13]);
    const api = vi.fn<ApiBinding["fetch"]>(async () => Response.json({ ok: true }));
    const headers = {
      Origin: origin,
      Cookie: "session_token=abc",
      "CF-Connecting-IP": "192.0.2.1",
      "Content-Type": "application/octet-stream",
    };
    const url = origin + "/api/admin/media/a%2Fb.webp?w=1&w=2";
    const request = new Request(url, { method: "POST", headers, body: bytes });
    await forwardApiRequests(apiEvent(request, api), page);

    const forwarded = api.mock.calls[0]?.[0];
    expect(forwarded?.url).toBe(url);
    expect(forwarded?.method).toBe("POST");
    expect(forwarded?.redirect).toBe("manual");
    expect(Object.fromEntries(forwarded?.headers ?? [])).toEqual(
      Object.fromEntries(new Headers(headers)),
    );
    expect(new Uint8Array((await forwarded?.arrayBuffer()) ?? [])).toEqual(bytes);
  });

  it("return the API's status, headers and cookies, with the security headers added", async () => {
    const headers = new Headers({ Location: "/admin", "Cache-Control": "no-store" });
    headers.append("Set-Cookie", "a=1; HttpOnly");
    headers.append("Set-Cookie", "b=2; HttpOnly");
    const { response } = visit(
      new Request(origin + "/api/auth/callback/google"),
      async () => new Response(null, { status: 302, headers }),
    );
    const answer = await response;
    expect(answer.status).toBe(302);
    expect(answer.headers.get("Location")).toBe("/admin");
    expect(answer.headers.getSetCookie()).toEqual(["a=1; HttpOnly", "b=2; HttpOnly"]);
    expect(answer.headers.get("X-Content-Type-Options")).toBe("nosniff");

    // Answers from a binding have immutable headers, like this one.
    const immutable = visit(new Request(origin + "/api/journeys"), async () =>
      Response.redirect(origin),
    );
    expect((await immutable.response).headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
  });

  it.each([
    ["fails", down],
    ["is not bound", undefined],
  ])("answer 503 without caching when the API %s", async (_name, api) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await visit(new Request(origin + "/api/journeys"), api).response;
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      error: "The service is temporarily unavailable. Please try again later.",
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain("private details");
  });

  it("never include pages", async () => {
    const api = vi.fn<ApiBinding["fetch"]>(down);
    const paths = ["/about", "/apinions", "/zh-hans/privacy", "/admin/login"];
    const responses = paths.map((path) => visit(new Request(origin + path), api).response);
    expect(await Promise.all((await Promise.all(responses)).map((item) => item.text()))).toEqual(
      paths.map(() => "page"),
    );
    expect(api).not.toHaveBeenCalled();
  });
});

describe("public journeys", () => {
  const stored = { ...ACROSS_IBERIA_JOURNEY, slug: "atlantic-coast" };

  it.each(["/", "/journeys", "/zh-hans/journeys/atlantic-coast", "/zh-hant"])(
    "are loaded for %s without the visitor's cookies",
    async (path) => {
      const api = vi.fn<ApiBinding["fetch"]>(async () => Response.json({ journeys: [stored] }));
      const request = new Request(origin + path, { headers: { Cookie: "session_token=abc" } });
      const { event, response } = visit(request, api);
      expect((await response).status).toBe(200);
      expect(event.locals.publicJourneys).toEqual([stored]);
      expect(api).toHaveBeenCalledOnce();
      expect(api.mock.calls[0]?.[0].url).toBe(origin + "/api/journeys");
      expect(api.mock.calls[0]?.[0].headers.get("Cookie")).toBeNull();
    },
  );

  it.each([
    ["the API fails", down],
    ["the API is not bound", undefined],
    ["the API answers an error", async () => Response.json({ error: "no" }, { status: 503 })],
    ["the answer is not JSON", async () => new Response("<html>")],
    ["the answer has another shape", async () => Response.json({ journeys: [{ slug: "x" }] })],
  ])("stay built in when %s", async (_name, api) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { event, response } = visit(new Request(origin + "/journeys"), api);
    expect((await response).status).toBe(200);
    expect(event.locals).not.toHaveProperty("publicJourneys");
  });

  it("stop waiting for an API that does not answer", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(AbortSignal.abort());
    const api = vi.fn<ApiBinding["fetch"]>(async ({ signal }) => {
      signal.throwIfAborted();
      return Response.json({ journeys: [stored] });
    });
    expect(await loadPublicJourneys(apiEvent(new Request(origin), api))).toBeUndefined();
    expect(timeout).toHaveBeenCalledExactlyOnceWith(5000);
  });
});
