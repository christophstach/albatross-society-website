import { beforeEach, describe, expect, it, vi } from "vitest";
import middlewares from "../middleware.ts";
import { apiEvent } from "./api-event.mock.ts";
import { readFromApi } from "./api.ts";
import type { ApiBinding } from "./env.ts";
import { observeWebsite } from "./observe.ts";

const origin = "https://albatross-society.com";
const forged = {
  traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01",
  tracestate: "vendor=1",
  baggage: "email=jane.golfer@example.com",
  b3: "0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-1",
};
const lines: string[] = [];
const records = () => lines.map((line): unknown => JSON.parse(line));
const anyTrace: unknown = expect.stringMatching(/^[0-9a-f]{32}$/);

beforeEach(() => {
  vi.restoreAllMocks();
  lines.length = 0;
  for (const method of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((line) => {
      lines.push(String(line));
    });
  }
});

/** Sends a request through every middleware inside its record, as the Worker does. */
function visit(request: Request, api?: ApiBinding["fetch"]) {
  const env = { VITE_DEPLOY_STAGE: "staging" };
  const event = apiEvent(request, api, env);
  const run = (index: number): Promise<Response> => {
    const middleware = middlewares[index];
    return middleware
      ? Promise.resolve(middleware(event, () => run(index + 1)))
      : Promise.resolve(new Response("page", { headers: { "Content-Type": "text/html" } }));
  };
  return observeWebsite(request, env, () => run(0));
}

describe("traces", () => {
  it.each(["/api/journeys", "/journeys"])(
    "of visitors are replaced on %s, and the API gets the recorded one",
    async (path) => {
      const api = vi.fn<ApiBinding["fetch"]>(async () => Response.json({ journeys: [] }));
      await visit(new Request(origin + path, { headers: { ...forged, "X-Kept": "1" } }), api);

      const forwarded = api.mock.calls[0]?.[0].headers;
      const [, traceId] = forwarded?.get("traceparent")?.split("-") ?? [];
      expect(records()).toMatchObject([{ service: "website", stage: "staging", traceId }]);
      expect(traceId).toMatch(/^[0-9a-f]{32}$/);
      expect(forged.traceparent).not.toContain(traceId);
      for (const name of ["tracestate", "baggage", "b3"]) expect(forwarded?.has(name)).toBe(false);
      expect(forwarded?.get("X-Kept")).toBe(path === "/journeys" ? null : "1");
    },
  );

  it("differ between requests", async () => {
    await Promise.all([visit(new Request(origin)), visit(new Request(origin))]);
    expect(new Set(lines.map((line) => /"traceId":"(\w+)"/.exec(line)?.[1])).size).toBe(2);
  });
});

const failingApi = async () =>
  Response.json({ error: "no" }, { status: 500, headers: { "X-A": "1" } });

const answerToFailure = async () => {
  const response = await visit(new Request(origin + "/api/journeys"), failingApi);
  return [response.status, Object.fromEntries(response.headers), await response.text()];
};

describe("records", () => {
  it("name a failed API call without its address, headers or error text", async () => {
    const request = new Request(
      `${origin}/api/auth/callback/google?state=secret-state&code=secret-code`,
      { headers: { Cookie: "session_token=secret", "User-Agent": "visitor-browser" } },
    );
    const response = await visit(request, async () => {
      throw new TypeError("secret-code for jane.golfer@example.com");
    });
    expect(response.status).toBe(503);
    expect(records()).toEqual([
      {
        level: "error",
        message: "Request failed.",
        service: "website",
        stage: "staging",
        operation: "googleCallback",
        method: "GET",
        route: "/api/auth/callback/google",
        status: 503,
        traceId: anyTrace,
        errorTag: "TypeError",
        errorCode: "API_UNAVAILABLE",
      },
    ]);
    expect(lines.join("\n")).not.toMatch(/secret|jane|visitor-browser/);
  });

  it("show that a page used its fallback", async () => {
    const response = await visit(new Request(origin + "/journeys"), async () => new Response("<"));
    expect(response.status).toBe(200);
    expect(records()).toMatchObject([
      {
        level: "error",
        operation: "renderPage",
        route: "/journeys",
        status: 200,
        errorTag: "SyntaxError",
        errorCode: "API_UNAVAILABLE",
      },
    ]);
  });

  it("never change the answer, even when the log is broken", async () => {
    const expected = await answerToFailure();
    expect(lines).toHaveLength(1);
    vi.spyOn(console, "error").mockImplementation(() => {
      throw new Error("The log is full.");
    });
    expect(await answerToFailure()).toEqual(expected);
    expect(lines).toHaveLength(1);
  });
});

it("reads without a request to record send no trace", async () => {
  const api = vi.fn<ApiBinding["fetch"]>(async () => Response.json({}));
  await readFromApi(apiEvent(new Request(origin), api), "/api/auth/me");
  expect(api.mock.calls[0]?.[0].headers.has("traceparent")).toBe(false);
});
