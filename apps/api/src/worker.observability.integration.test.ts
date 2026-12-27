import { SignInResponseSchema } from "@albatross/contracts/schemas";
import * as Tracer from "effect/Tracer";
import { afterEach, assert, beforeEach, describe, expect, it, vi } from "vitest";

// The Worker takes over the console when it is imported, so the spies must exist before that.
const { lines, writeLine } = vi.hoisted(() => {
  const written: string[] = [];
  const spy = vi.fn((...values: readonly unknown[]) => {
    written.push(values.map(String).join(" "));
  });
  for (const method of ["debug", "log", "info", "warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation(spy);
  }
  return { lines: written, writeLine: spy };
});

import { approvedAdminEmails } from "./server/approved-admins.ts";
import { readRecords } from "./server/log.mock.ts";
import { RATE_LIMITS } from "./server/rate-limits.ts";
import { readJson } from "./server/response.mock.ts";
import { createSqliteD1 } from "./server/sqlite-d1.mock.ts";
import worker from "./worker.ts";

const origin = "https://example.com";
const traceId = "0af7651916cd43dd8448eb211c80319c";
const traceparent = `00-${traceId}-b7ad6b7169203331-01`;
const anyTrace: unknown = expect.stringMatching(/^[0-9a-f]{32}$/);
const adminEmail = approvedAdminEmails[0] ?? "";

const inquiry = {
  name: "Jane Golfer",
  email: "jane.golfer@example.com",
  message: "Private wishes",
  website: "",
  elapsedMs: 3000,
};
/** Everything personal or secret that the requests in this file contain. */
const SECRETS = [
  /jane|golfer|private wishes/i,
  /secret-code|secret-token|secret-state|session_token/i,
  /unapproved|192\.0\.2\.1|visitor-browser/i,
  new RegExp(adminEmail.replaceAll(".", "\\."), "i"),
];

let sqlite: ReturnType<typeof createSqliteD1>;
let env: Record<string, unknown>;
const send = vi.fn<() => Promise<unknown>>();
let background: Promise<unknown>[];

const records = () => readRecords(lines.map((line) => [line]));

function call(path: string, init: RequestInit = {}) {
  const headers = new Headers({
    origin,
    traceparent,
    "CF-Connecting-IP": "192.0.2.1",
    "User-Agent": "visitor-browser",
  });
  for (const [name, value] of new Headers(init.headers)) headers.set(name, value);
  return worker.fetch(new Request(origin + path, { ...init, headers }), env, {
    waitUntil: (task: Promise<unknown>) => background.push(task),
  });
}
const submit = (body: unknown) =>
  call("/api/inquiries", { method: "POST", body: JSON.stringify(body) });

const answers = async () => {
  const response = await submit({ ...inquiry, email: "jane.golfer" });
  const failed = await call("/api/admin/inquiries");
  return Promise.all(
    [response, failed].map(async (answer) => ({
      status: answer.status,
      headers: Object.fromEntries(answer.headers),
      body: await answer.text(),
    })),
  );
};
async function start() {
  const started = await call("/api/auth/sign-in/google", { method: "POST" });
  const { url } = await readJson(started, SignInResponseSchema);
  const state = new URL(url).searchParams.get("state");
  assert.exists(state);
  const cookie = started.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  lines.length = 0;
  return { state, cookie };
}
const callback = (query: string, cookie = "") =>
  call(`/api/auth/callback/google?${query}`, { headers: { cookie } });
const callbackRecord = (fields: object): unknown =>
  expect.objectContaining({ operation: "googleCallback", traceId, ...fields });

const runSchedule = () => worker.scheduled({ cron: "", scheduledTime: 0, noRetry() {} }, env);

/** Lets Google confirm the address, and returns everything secret of this attempt. */
async function signIn(email: string) {
  const { state, cookie } = await start();
  const profile = { sub: "google-user", name: "Jane Golfer", email, email_verified: true };
  const claims = Buffer.from(JSON.stringify(profile)).toString("base64url");
  vi.stubGlobal("fetch", async () =>
    Response.json({
      access_token: "secret-token",
      token_type: "Bearer",
      expires_in: 3600,
      id_token: `e30.${claims}.secret-token`,
    }),
  );
  const response = await callback(`state=${state}&code=secret-code`, cookie);
  const session = response.headers.getSetCookie().find((value) => value.includes("session_token"));
  return { state, claims, session: session?.split(";")[0] };
}

beforeEach(() => {
  lines.length = 0;
  background = [];
  sqlite = createSqliteD1();
  send.mockReset().mockResolvedValue({ messageId: "message-1" });
  env = {
    DB: sqlite.DB,
    INQUIRY_EMAIL: { send },
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: "test-secret-with-at-least-32-characters",
    ADMIN_EMAILS: approvedAdminEmails.join(","),
    GOOGLE_CLIENT_ID: "test-client",
    GOOGLE_CLIENT_SECRET: "secret-token-client",
    VITE_DEPLOY_STAGE: "staging",
    ...Object.fromEntries(
      Object.values(RATE_LIMITS).map(({ binding }) => [
        binding,
        { limit: async () => ({ success: true }) },
      ]),
    ),
  };
});
afterEach(() => {
  // Every scenario in this file must keep people and credentials out of the log.
  for (const secret of SECRETS) expect(lines.join("\n")).not.toMatch(secret);
  // Restoring every mock would also undo the Worker's own console.
  vi.unstubAllGlobals();
  sqlite.db.close();
});

describe("API requests", () => {
  it("write one record with the trace of the website", async () => {
    await call("/api/media/missing.webp?note=jane.golfer@example.com");
    expect(records()).toEqual([
      {
        level: "info",
        message: "Request completed.",
        service: "api",
        stage: "staging",
        operation: "getMedia",
        method: "GET",
        route: "/api/media/:key",
        status: 404,
        traceId,
        errorTag: "NotFound",
      },
    ]);
  });

  it("start a trace of their own without a usable one", async () => {
    await call("/api/journeys", { headers: { traceparent: "00-jane-golfer-01" } });
    expect(records()).toEqual([
      expect.objectContaining({ operation: "listPublicJourneys", traceId: anyTrace }),
    ]);
  });

  it("say why an inquiry was rejected, but not what was sent", async () => {
    expect((await submit({ ...inquiry, email: "jane.golfer" })).status).toBe(400);
    expect(records()).toMatchObject([
      { operation: "createInquiry", status: 400, errorTag: "InvalidInput", traceId },
    ]);
  });

  it("say why an inquiry was not stored, although the database error quotes it", async () => {
    // D1 reports its codes inside the message.
    env.DB = {
      ...sqlite.DB,
      batch: async () => {
        throw new Error("D1_ERROR: jane.golfer@example.com: SQLITE_CONSTRAINT");
      },
    };
    expect((await submit(inquiry)).status).toBe(500);
    expect(records()).toEqual([
      expect.objectContaining({
        level: "error",
        message: "Request failed.",
        operation: "createInquiry",
        status: 500,
        errorCode: "SQLITE_CONSTRAINT",
        traceId,
      }),
    ]);
  });

  it("answer the same when the log is broken", async () => {
    const expected = await answers();
    const before = lines.length;
    writeLine.mockImplementation(() => {
      throw new Error("The log is full.");
    });
    expect(await answers()).toEqual(expected);
    expect(lines).toHaveLength(before);
    writeLine.mockImplementation((...values) => {
      lines.push(values.map(String).join(" "));
    });
  });
});

describe("sign-in", () => {
  it("records an unknown state without the state or code", async () => {
    await callback("state=secret-state&code=secret-code");
    expect(records()).toEqual([
      callbackRecord({
        message: "Sign-in library reported a problem.",
        errorCode: "AUTH_STATE_INVALID",
      }),
      callbackRecord({ message: "Request completed.", status: 302 }),
    ]);
  });

  it("records a missing state without the error text from the address", async () => {
    await callback("error=jane.golfer@example.com&code=secret-code");
    expect(records()).toContainEqual(callbackRecord({ errorCode: "AUTH_STATE_MISSING" }));
  });

  it("records a refused code without the answer from Google", async () => {
    const { state, cookie } = await start();
    vi.stubGlobal("fetch", async () =>
      Response.json({ error: "invalid_grant secret-code" }, { status: 400 }),
    );
    await callback(`state=${state}&code=secret-code`, cookie);
    expect(records()).toContainEqual(callbackRecord({ errorCode: "AUTH_CODE_REJECTED" }));
    expect(lines.join("\n")).not.toContain(state);
  });

  it.each([
    [
      "an address that is not approved",
      "unapproved@example.com",
      "",
      { errorCode: "AUTH_NOT_APPROVED" },
    ],
    [
      "a database that fails",
      adminEmail,
      "DROP TABLE auth_account",
      { errorTag: "DrizzleQueryError", errorCode: "ERR_SQLITE_ERROR" },
    ],
  ])("records %s without the profile or tokens", async (_name, email, sql, reason) => {
    sqlite.db.exec(sql);
    const { state, claims, session } = await signIn(email);
    expect(session).toBeUndefined();
    expect(records()).toContainEqual(
      callbackRecord({ message: "Sign-in library reported a problem.", ...reason }),
    );
    expect(lines.join("\n")).not.toContain(claims);
    expect(lines.join("\n")).not.toContain(state);
  });

  it("records a session check that fails without the session token", async () => {
    const { session = "" } = await signIn(adminEmail);
    expect(session).not.toBe("");
    sqlite.db.exec("DROP TABLE auth_session");
    lines.length = 0;
    expect((await call("/api/auth/me", { headers: { cookie: session } })).status).toBe(503);
    expect(records()).toContainEqual(
      expect.objectContaining({
        level: "error",
        message: "Request failed.",
        operation: "getCurrentAdmin",
        status: 503,
        traceId,
      }),
    );
    expect(lines.join("\n")).not.toContain(session.split("=")[1]);
  });
});

describe("notification jobs", () => {
  it("share the trace of the request that created them", async () => {
    await submit(inquiry);
    await Promise.all(background);
    const jobId = sqlite.db.prepare("SELECT id FROM inquiries").get()?.id;
    expect(records()).toContainEqual({
      level: "info",
      message: "Inquiry notification was sent.",
      service: "api",
      stage: "staging",
      operation: "deliverNotification",
      traceId,
      jobId,
      attempt: 1,
      jobState: "sent",
    });
  });

  it("record job, attempt and code under the trace of their run", async () => {
    send.mockRejectedValue(
      Object.assign(new Error("refused jane.golfer@example.com"), {
        code: "E_SENDER_NOT_VERIFIED",
      }),
    );
    await submit(inquiry);
    await Promise.all(background);
    sqlite.db.exec("UPDATE inquiry_notifications SET state = 'pending'");
    lines.length = 0;
    await runSchedule();
    const jobId = sqlite.db.prepare("SELECT id FROM inquiries").get()?.id;
    const written = records();
    expect(written).toEqual([
      expect.objectContaining({
        level: "error",
        operation: "deliverNotification",
        jobId,
        attempt: 2,
        jobState: "failed",
        errorCode: "E_SENDER_NOT_VERIFIED",
        traceId: anyTrace,
      }),
      {
        level: "info",
        message: "Job completed.",
        service: "api",
        stage: "staging",
        operation: "processDueNotifications",
        traceId: anyTrace,
      },
    ]);
    expect(new Set(lines.map((line) => /"traceId":"(\w+)"/.exec(line)?.[1])).size).toBe(1);
  });

  it("fail the run without passing on the database error", async () => {
    sqlite.db.exec("DROP TABLE inquiry_notifications");
    await expect(runSchedule()).rejects.toThrow(/^Failed\. The log record/);
    expect(records()).toEqual([
      expect.objectContaining({
        level: "error",
        message: "Job failed.",
        operation: "processDueNotifications",
        errorTag: "DrizzleQueryError",
      }),
    ]);
  });
});

it("withholds what libraries write to the console", () => {
  const library = globalThis.console;
  library.error("Failed for jane.golfer@example.com", new TypeError("Private wishes"));
  library.log({ email: "jane.golfer@example.com" });
  expect(records()).toEqual([
    {
      level: "error",
      message: "A library wrote to the log. Its text was withheld.",
      errorTag: "TypeError",
    },
    { level: "warn", message: "A library wrote to the log. Its text was withheld." },
  ]);
});

it("names service methods in spans that hold nothing else", async () => {
  const spans: Tracer.NativeSpan[] = [];
  const tracer = vi.spyOn(Tracer.nativeTracer, "span").mockImplementation((options) => {
    const span = new Tracer.NativeSpan(options);
    spans.push(span);
    return span;
  });
  await submit(inquiry);
  await Promise.all(background);
  await call("/api/admin/inquiries");
  await call("/api/media/jane.golfer.webp");

  tracer.mockRestore();
  expect(spans.map(({ name }) => name)).toEqual(
    expect.arrayContaining([
      "InquiryRepository.create",
      "Notifications.deliver",
      "Notifications.claim",
      "InquiryRepository.find",
      "Notifications.send",
      "Notifications.storeResult",
      "Auth.requireAdmin",
      "Media.serve",
    ]),
  );
  for (const span of spans) {
    expect(span.traceId).toBe(traceId);
    expect(["jobId", "attempt"]).toEqual(expect.arrayContaining([...span.attributes.keys()]));
    for (const secret of SECRETS) {
      expect(JSON.stringify([span.name, ...span.attributes])).not.toMatch(secret);
    }
  }
});
