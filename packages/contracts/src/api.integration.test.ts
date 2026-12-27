import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import { HttpApi, HttpApiBuilder, HttpApiSchema } from "effect/http-api";
import { describe, expect, it } from "vitest";
import { AuthApi, PublicApi, RateLimited, SiteApi, Unauthorized } from "./api.ts";
import { FIXTURES, fixture, type Fixture } from "./fixtures.mock.ts";
import { FailureBodySchema } from "./schemas/failure.ts";
import { PublicJourneysResponseSchema, PublicSiteMediaResponseSchema } from "./schemas/index.ts";

type Responses = ReadonlyMap<number, readonly Schema.Top[]>;

const contract = new Map<string, { responses: Responses; payload: Schema.Top | undefined }>();
HttpApi.reflect(SiteApi, {
  onGroup: () => undefined,
  onEndpoint: ({ endpoint, successes, errors }) => {
    // The reflection leaves out streams. `getMedia` has the only one.
    const reflected = new Set([...successes.values()].flat());
    const streams = [...endpoint.success].filter((schema) => !reflected.has(schema));
    contract.set(endpoint.identifier, {
      responses: new Map<number, readonly Schema.Top[]>([
        ...successes,
        ...errors,
        ...(streams.length > 0 ? ([[200, streams]] as const) : []),
      ]),
      payload: endpoint.payload.get("application/json")?.schemas[0],
    });
  },
});

// Reflected schemas have forgotten that they need no services.
const run = Effect.runSyncWith(Context.makeUnsafe<unknown>(new Map()));

function roundTrip(schema: Schema.Top, value: unknown): unknown {
  const decoded = run(Schema.decodeUnknownEffect(schema)(value));
  return run(Schema.encodeUnknownEffect(schema)(decoded));
}

const readHeaders = Schema.decodeUnknownSync(Schema.Record(Schema.String, Schema.String));

function pick(headers: Fixture["response"]["headers"], fields: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(headers).filter(([name]) => name in fields));
}

/** Reads a recorded response as a client would, and writes it again as a server would. */
function expectUnchanged({ response: { headers, json } }: Fixture, schema: Schema.Top) {
  if (HttpApiSchema.isWithHeaders(schema)) {
    expect(headers).toMatchObject(readHeaders(roundTrip(schema.headers, headers)));
    if (json !== undefined) expect(roundTrip(schema.schema, json)).toEqual(json);
    return;
  }
  const parts = HttpApiSchema.getEncodeToWithHeadersParts(schema);
  if (parts) {
    const expected = { body: json, headers: pick(headers, parts.headers.fields) };
    expect(roundTrip(schema, { body: json, headers })).toEqual(expected);
    return;
  }
  expect(roundTrip(schema, json)).toEqual(json);
}

const isUnrouted = (entry: Fixture) => entry.response.status === 405;

describe("recorded responses", () => {
  it("cover every operation", () => {
    expect(new Set(FIXTURES.map((entry) => entry.operation))).toEqual(new Set(contract.keys()));
  });

  it("contain no address outside the reserved example domain", () => {
    const addresses = JSON.stringify(FIXTURES).match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
    expect(addresses.length).toBeGreaterThan(0);
    expect(addresses.filter((address) => !address.endsWith("@example.com"))).toEqual([]);
  });

  it.each(FIXTURES.filter((entry) => !isUnrouted(entry)))(
    "$operation, $name: the contract reads and writes it unchanged",
    (entry) => {
      const [schema, ...others] =
        contract.get(entry.operation)?.responses.get(entry.response.status) ?? [];
      expect(others).toEqual([]);
      if (!schema) throw new Error(`Status ${entry.response.status} is not declared.`);
      expectUnchanged(entry, schema);
    },
  );

  it("use the usual body when no operation answers", () => {
    const unrouted = FIXTURES.filter(isUnrouted);
    expect(unrouted.length).toBeGreaterThan(0);
    for (const entry of unrouted) expectUnchanged(entry, FailureBodySchema);
  });

  it.each(
    FIXTURES.filter(
      (entry) => !/^(\/api\/(journeys|site-media|media|inquiries))/.test(entry.request.path),
    ),
  )("$operation, $name: stays out of shared caches", (entry) => {
    expect(entry.response.headers["cache-control"]).toBe("no-store");
  });
});

describe("recorded inputs", () => {
  const withBody = FIXTURES.flatMap((entry) => {
    const { body } = entry.request;
    return body === undefined || body === "{" ? [] : [{ ...entry, body }];
  });

  it.each(withBody)("$operation, $name: is accepted exactly when the server did", (entry) => {
    const payload = contract.get(entry.operation)?.payload;
    // The upload is a form, which the server reads itself.
    if (!payload) {
      expect(entry.operation).toBe("uploadMedia");
      return;
    }
    const exit = Effect.runSyncExitWith(Context.makeUnsafe<unknown>(new Map()))(
      Schema.decodeUnknownEffect(payload)(JSON.parse(entry.body)),
    );
    const refusedSlot = entry.name === "unknown slot";
    expect(exit._tag).toBe(entry.response.status === 400 && !refusedSlot ? "Failure" : "Success");
  });
});

const recordedJson = (operation: string, name: string) => fixture(operation, name).response.json;
const raw = (operation: string, name: string) => {
  const { status, headers } = fixture(operation, name).response;
  return HttpServerResponse.empty({ status, headers });
};

// The API Worker will be built this way. Better Auth and media answer with their own responses.
describe("a server built from the contract", () => {
  const Api = HttpApi.make("test").add(PublicApi, AuthApi);
  const { withHeaders } = HttpApiSchema;
  const publicHandlers = HttpApiBuilder.group(Api, "public", (handlers) =>
    handlers
      .handle("listPublicJourneys", () =>
        Effect.succeed(
          withHeaders({
            body: Schema.decodeUnknownSync(PublicJourneysResponseSchema)(
              recordedJson("listPublicJourneys", "without drafts"),
            ),
            headers: { "cache-control": "public, max-age=60" },
          }),
        ),
      )
      .handle("getPublicSiteMedia", () =>
        Effect.succeed(
          withHeaders({
            body: Schema.decodeUnknownSync(PublicSiteMediaResponseSchema)(
              recordedJson("getPublicSiteMedia", "one customized slot"),
            ),
            headers: { "cache-control": "public, max-age=60" },
          }),
        ),
      )
      .handleRaw("getMedia", ({ headers }) =>
        Effect.succeed(raw("getMedia", headers["if-none-match"] ? "not modified" : "original")),
      )
      .handle("createInquiry", () =>
        Effect.fail(
          new RateLimited({
            message: "Too many requests. Please try again in a minute.",
            retryAfter: "60",
          }),
        ),
      ),
  );
  const authHandlers = HttpApiBuilder.group(Api, "auth", (handlers) =>
    handlers
      .handle("getCurrentAdmin", () => Effect.fail(new Unauthorized({ message: "Unauthorized" })))
      .handleRaw("signInWithGoogle", () =>
        Effect.succeed(
          HttpServerResponse.jsonUnsafe(
            recordedJson("signInWithGoogle", "limited by Better Auth"),
            {
              status: 429,
              headers: { "x-retry-after": "60" },
            },
          ),
        ),
      )
      .handleRaw("googleCallback", () => Effect.succeed(raw("googleCallback", "signed in")))
      .handle("logout", () =>
        Effect.succeed(
          withHeaders({
            body: { ok: true, logoutUrl: "/admin/login" },
            headers: { "cache-control": "no-store" },
          }),
        ),
      ),
  );
  const { handler } = HttpRouter.toWebHandler(
    HttpApiBuilder.layer(Api).pipe(
      Layer.provide([publicHandlers, authHandlers]),
      Layer.provide(HttpServer.layerServices),
    ),
    { disableLogger: true },
  );

  it.each([
    ["listPublicJourneys", "without drafts", {}],
    ["listPublicJourneys", "headers only", {}],
    ["getPublicSiteMedia", "one customized slot", {}],
    ["getMedia", "not modified", { "if-none-match": '"etag"' }],
    ["createInquiry", "quota used up", {}],
    ["getCurrentAdmin", "no session", {}],
    ["signInWithGoogle", "limited by Better Auth", {}],
    ["googleCallback", "signed in", {}],
    ["logout", "signed out", {}],
  ])("answers %s, %s as recorded", async (operation, name, headers) => {
    const { request, response } = fixture(operation, name);
    const answer = await handler(
      new Request(`https://example.com${request.path}`, {
        method: request.method,
        headers: { "Content-Type": "application/json", ...headers },
        ...(request.body === undefined ? {} : { body: request.body }),
      }),
    );
    expect(answer.status).toBe(response.status);
    const sent = Object.fromEntries(answer.headers);
    // Failures get `no-store` from the server's own middleware.
    const { "cache-control": cacheControl, ...recorded } = response.headers;
    expect(sent).toMatchObject(recorded);
    if (response.status < 400) expect(sent["cache-control"]).toBe(cacheControl);
    const body = await answer.text();
    if (response.json === undefined) expect(body).toBe("");
    else expect(JSON.parse(body)).toEqual(response.json);
  });
});
