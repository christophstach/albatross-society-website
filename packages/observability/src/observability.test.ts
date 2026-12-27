import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Tracer from "effect/Tracer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALLOWED_FIELDS, allowedFields } from "./fields.ts";
import {
  describeApiRequest,
  describeError,
  inSpan,
  noteFailure,
  observe,
  scopeContext,
  setTraceHeaders,
  withholdLibraryOutput,
  writeRecord,
  type Work,
} from "./index.ts";

const work: Work = {
  kind: "request",
  service: "api",
  stage: "staging",
  operation: "createInquiry",
};
const personal = "Jane Golfer <jane.golfer@example.com>";
const anyTrace: unknown = expect.stringMatching(/^[0-9a-f]{32}$/);
const lines: string[] = [];
const records = () => lines.map((line): unknown => JSON.parse(line));

beforeEach(() => {
  lines.length = 0;
  for (const method of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((line) => lines.push(String(line)));
  }
});
afterEach(() => {
  expect(lines.join("\n")).not.toMatch(/jane|golfer/i);
});

/** Writes a record after a pause in promises and one in effects. */
const slowRequest = (operation: string, wait: number) =>
  observe({ ...work, operation }, async () => {
    await Effect.runPromise(Effect.sleep(wait));
    const later = Effect.andThen(
      Effect.sleep(wait),
      Effect.sync(() => writeRecord("Warn", "authProblem")),
    );
    await Effect.runPromise(later);
    return new Response();
  });

describe("records", () => {
  it("are one line of JSON with the given fields", () => {
    writeRecord("Error", "notificationProblem", {
      jobId: "3f0c1f0e-0000-4000-8000-000000000000",
      attempt: 2,
      jobState: "failed",
      errorCode: "E_SENDER_NOT_VERIFIED",
    });
    expect(lines).toEqual([
      '{"level":"error","message":"Inquiry notification needs attention.",' +
        '"jobId":"3f0c1f0e-0000-4000-8000-000000000000","attempt":2,"jobState":"failed",' +
        '"errorCode":"E_SENDER_NOT_VERIFIED"}',
    ]);
  });

  it("contain only the fields on the list", () => {
    expect(ALLOWED_FIELDS).toEqual([
      "service",
      "stage",
      "operation",
      "method",
      "route",
      "status",
      "traceId",
      "jobId",
      "attempt",
      "jobState",
      "errorTag",
      "errorCode",
      "table",
      "recordId",
    ]);
    const fields = { status: 200, email: personal, message: personal, cookie: personal };
    expect(allowedFields(fields)).toEqual({ status: 200 });
  });

  it.each(ALLOWED_FIELDS)("leave out %s when it holds free text", (field) => {
    for (const value of [personal, "jane.golfer@example.com", "/x?code=golfer", "a b", {}, null]) {
      expect(allowedFields(Object.fromEntries([[field, value]]))).toEqual({});
    }
  });

  it("withhold what other code logs through Effect", () => {
    Effect.logError(personal, new Error(personal)).pipe(
      Effect.provideContext(scopeContext()),
      Effect.runSync,
    );
    expect(records()).toEqual([
      { level: "warn", message: "A library wrote to the log. Its text was withheld." },
    ]);
  });
});

describe("errors", () => {
  const schemaError = Effect.runSync(
    Effect.flip(
      Schema.decodeUnknownEffect(Schema.Struct({ email: Schema.Number }))({ email: personal }),
    ),
  );

  it.each([
    ["schema", schemaError, { errorTag: "SchemaError", errorCode: undefined }],
    [
      "database",
      new Error(`Failed query: insert\nparams: ${personal}`, {
        cause: new Error(`D1_ERROR: ${personal}: SQLITE_CONSTRAINT`),
      }),
      { errorTag: "Error", errorCode: "SQLITE_CONSTRAINT" },
    ],
    [
      "mail",
      Object.assign(new Error(personal), { code: "E_RATE_LIMIT_EXCEEDED" }),
      { errorTag: "Error", errorCode: "E_RATE_LIMIT_EXCEEDED" },
    ],
    [
      "auth",
      Object.assign(new TypeError(personal), { code: personal, state: "golfer" }),
      { errorTag: "TypeError", errorCode: undefined },
    ],
  ])("from %s keep only their tag and code", async (_name, error, described) => {
    expect(describeError(error)).toEqual(described);
    await expect(observe(work, () => Promise.reject(error))).rejects.toThrow(
      /^Failed\. The log record/,
    );
    expect(records()).toStrictEqual([
      Object.fromEntries(
        Object.entries({
          level: "error",
          message: "Request failed.",
          service: "api",
          stage: "staging",
          operation: "createInquiry",
          traceId: anyTrace,
          ...described,
        }).filter(([, value]) => value !== undefined),
      ),
    ]);
  });

  it("that are plain text are not repeated", () => {
    expect(describeError(personal)).toEqual({ errorTag: "string", errorCode: undefined });
  });

  it("cannot smuggle text through their name", () => {
    writeRecord(
      "Error",
      "requestFailed",
      describeError(Object.assign(new Error(), { name: personal })),
    );
    expect(records()).toEqual([{ level: "error", message: "Request failed." }]);
  });
});

describe("requests", () => {
  it("return the same answer and add the first failure to their record", async () => {
    const answer = new Response("page");
    const result = await observe(work, async () => {
      noteFailure(new TypeError(personal), "API_UNAVAILABLE");
      noteFailure(new Error("later"));
      return answer;
    });
    expect(result).toBe(answer);
    expect(records()).toMatchObject([
      { level: "error", status: 200, errorTag: "TypeError", errorCode: "API_UNAVAILABLE" },
    ]);
  });

  it("keep their own trace while they run at the same time", async () => {
    await Promise.all([slowRequest("first", 4), slowRequest("second", 2), slowRequest("third", 6)]);
    const pairs = lines.map((line) =>
      /"operation":"\w+".*"traceId":"\w+"/.exec(line)?.[0].replace(/,"status":\d+/, ""),
    );
    expect(pairs).toHaveLength(6);
    expect(new Set(pairs).size).toBe(3);
  });

  it("replace trace headers and pass on their own trace", async () => {
    const forged = "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01";
    const headers = new Headers({
      traceparent: forged,
      tracestate: "a=1",
      baggage: "email=golfer",
      b3: "1",
      "X-B3-TraceId": "1",
      Cookie: "a=1",
    });
    await observe(work, async () => setTraceHeaders(headers));
    expect([...headers.keys()]).toEqual(["cookie", "traceparent"]);
    expect(headers.get("traceparent")).not.toBe(forged);

    await observe({ ...work, traceparent: headers.get("traceparent") ?? null }, async () => 1);
    const [first, second] = lines.map((line) => /"traceId":"(\w+)"/.exec(line)?.[1]);
    expect(first).toBe(second);
  });

  it("are named without anything from their address", () => {
    expect(describeApiRequest("GET", "/api/media/jane.golfer.webp")).toEqual({
      operation: "getMedia",
      method: "GET",
      route: "/api/media/:key",
    });
    expect(describeApiRequest("HEAD", "/api/journeys//").operation).toBe("listPublicJourneys");
    expect(describeApiRequest("PUT", "/api/inquiries")).toEqual({
      operation: "unmatched",
      method: "PUT",
      route: "/api/inquiries",
    });
    expect(describeApiRequest("JANE", "/api/jane.golfer@example.com")).toEqual({
      operation: "unmatched",
      method: "OTHER",
      route: "unmatched",
    });
  });
});

it("a broken log changes nothing", async () => {
  for (const method of ["info", "error"] as const) {
    vi.spyOn(console, method).mockImplementation(() => {
      throw new Error("The log is full.");
    });
  }
  const answer = Response.json({ ok: true }, { status: 503 });
  expect(await observe(work, async () => answer)).toBe(answer);
  expect(lines).toEqual([]);
});

it("a service method becomes a span below its request, with listed attributes only", async () => {
  const spans: Tracer.Span[] = [];
  const tracer = Tracer.make({
    span: (options) => {
      const span = new Tracer.NativeSpan(options);
      spans.push(span);
      return span;
    },
  });
  await observe(work, () =>
    inSpan("Inquiry.create", Effect.void, { attempt: 1, jobId: personal }).pipe(
      Effect.provideContext(scopeContext()),
      Effect.provideService(Tracer.Tracer, tracer),
      Effect.runPromise,
    ),
  );
  expect(spans.map(({ name }) => name)).toEqual(["Inquiry.create"]);
  expect(spans.map(({ attributes }) => [...attributes])).toEqual([[["attempt", 1]]]);
  expect(records()).toMatchObject([{ traceId: spans[0]?.traceId }]);
  expect(spans[0] && Option.isSome(spans[0].parent)).toBe(true);
});

it("library output keeps only the kind of error, except on a developer's machine", async () => {
  const written: unknown[][] = [];
  const target = { ...console };
  for (const method of ["debug", "log", "info", "warn", "error", "trace"] as const) {
    target[method] = (...values: unknown[]) => written.push(values);
  }
  withholdLibraryOutput(target);
  // A second start, as after a reload in local development, must not withhold our own records.
  withholdLibraryOutput(target);
  await observe(work, async () => target.error(personal, new TypeError(personal)));
  expect(written.map(([line]): unknown => JSON.parse(String(line)))).toMatchObject([
    {
      level: "error",
      message: "A library wrote to the log. Its text was withheld.",
      operation: "createInquiry",
      errorTag: "TypeError",
    },
    { message: "Request completed." },
  ]);

  written.length = 0;
  await observe({ ...work, stage: "dev" }, async () => target.warn(personal));
  expect(written[0]).toEqual([personal]);
});
