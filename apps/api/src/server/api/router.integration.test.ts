import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "@albatross/web/content/journeys";
import {
  InquiriesResponseSchema,
  InquiryCreatedResponseSchema,
  SignInResponseSchema,
} from "@albatross/contracts/schemas";
import { approvedAdminEmails } from "../approved-admins.ts";
import { MAX_MEDIA_FILE_SIZE } from "../media.ts";
import { RATE_LIMITS, type QuotaGroup } from "../rate-limits.ts";
import { readJson } from "../response.mock.ts";
import { createSqliteD1 } from "../sqlite-d1.mock.ts";
import { WRITE_POLICIES } from "./admission.ts";
import { handleApi } from "./router.ts";
import type { WaitUntil } from "./api.ts";

const origin = "https://example.com";
const ip = "192.0.2.1";
const inquiry = {
  name: "Jane Golfer",
  email: "jane@example.com",
  message: "Autumn in Portugal.",
  website: "",
  elapsedMs: 3000,
};

let sqlite: ReturnType<typeof createSqliteD1>;
let env: Record<string, unknown>;
let cookie: string;
const send = vi.fn(async () => ({ messageId: "message-1" }));
const limit = vi.fn(async (_options: { key: string }) => ({ success: true }));
const bucket = {
  get: vi.fn(async () => null),
  put: vi.fn(async (_key: string, bytes: ArrayBuffer) => ({ size: bytes.byteLength })),
  delete: vi.fn(async () => {}),
  list: vi.fn(async () => ({ objects: [], truncated: false })),
};

async function call(path: string, init: RequestInit = {}, waitUntil?: WaitUntil) {
  const headers = new Headers({ origin, "CF-Connecting-IP": ip, cookie });
  for (const [name, value] of new Headers(init.headers)) {
    if (value) headers.set(name, value);
    else headers.delete(name);
  }
  // Node needs `duplex` for streamed bodies.
  const options = { ...init, headers, duplex: "half" };
  return handleApi(new Request(origin + path, options), env, waitUntil);
}

const anyText: unknown = expect.any(String);
const failureBody = { error: anyText };

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

/** Everything a rejected write must leave unchanged. */
function snapshot() {
  const tables = sqlite.db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map(({ name }) => [name, sqlite.db.prepare(`SELECT * FROM "${String(name)}"`).all()]);
  return {
    tables,
    mail: send.mock.calls.length,
    puts: bucket.put.mock.calls.length,
    deletes: bucket.delete.mock.calls.length,
  };
}

/** Signs in through the router. Only Google's token response is mocked. */
async function signIn() {
  const started = await call("/api/auth/sign-in/google", { method: "POST" });
  expect(started.status).toBe(200);
  const state = new URL((await readJson(started, SignInResponseSchema)).url).searchParams.get(
    "state",
  );
  const stateCookie = started.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const profile = {
    sub: "google-user",
    name: "Editor",
    email: approvedAdminEmails[0],
    email_verified: true,
  };
  vi.stubGlobal("fetch", async () =>
    Response.json({
      access_token: "test",
      token_type: "Bearer",
      expires_in: 3600,
      id_token: "e30." + Buffer.from(JSON.stringify(profile)).toString("base64url") + ".test",
    }),
  );
  const response = await call(`/api/auth/callback/google?state=${state}&code=test`, {
    headers: { origin: "", cookie: stateCookie },
  });
  expect(response.headers.get("Location")).toBe("/admin");
  const session = response.headers.getSetCookie().find((c) => c.includes("session_token="));
  return session?.split(";")[0] ?? "";
}

beforeEach(async () => {
  vi.clearAllMocks();
  limit.mockImplementation(async () => ({ success: true }));
  sqlite = createSqliteD1();
  cookie = "";
  env = {
    DB: sqlite.DB,
    MEDIA: bucket,
    INQUIRY_EMAIL: { send },
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: crypto.randomUUID(),
    ADMIN_EMAILS: approvedAdminEmails.join(","),
    GOOGLE_CLIENT_ID: "test-client",
    GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
    VITE_DEPLOY_STAGE: "production",
  };
  for (const { binding } of Object.values(RATE_LIMITS)) env[binding] = { limit };
  cookie = await signIn();
  await call("/api/inquiries", post(inquiry));
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
  sqlite.db.close();
});

// Each of these succeeds for the signed-in admin when no check rejects it.
const writes: readonly (readonly [string, QuotaGroup, string, () => RequestInit])[] = [
  ["inquiry", "inquiry", "/api/inquiries", () => post(inquiry)],
  ["sign-in", "auth", "/api/auth/sign-in/google", () => ({ method: "POST" })],
  ["logout", "auth", "/api/auth/logout", () => ({ method: "POST" })],
  [
    "journey creation",
    "admin",
    "/api/admin/journeys",
    () => post({ ...ACROSS_IBERIA_JOURNEY, slug: "new-journey", sortOrder: 1 }),
  ],
  ["media upload", "upload", "/api/admin/media", () => upload(16)],
];

function upload(size: number): RequestInit {
  const body = new FormData();
  body.append("file", new File([new Uint8Array(size)], "course.webp", { type: "image/webp" }));
  return { method: "POST", body };
}

describe.each(writes)("write admission for %s", (_name, group, path, init) => {
  const { maxBytes } = WRITE_POLICIES[group];

  async function expectRejected(status: number, overrides: RequestInit = {}) {
    const before = snapshot();
    const response = await call(path, { ...init(), ...overrides });
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(failureBody);
    expect(snapshot()).toEqual(before);
    return response;
  }

  it("admits a valid request and counts it once against its own quota", async () => {
    const own = vi.fn(async () => ({ success: true }));
    env[RATE_LIMITS[group].binding] = { limit: own };
    expect((await call(path, init())).ok).toBe(true);
    expect(own).toHaveBeenCalledExactlyOnceWith({ key: ip });
    expect(limit).not.toHaveBeenCalled();
  });

  it("rejects a missing or foreign origin before counting it", async () => {
    await expectRejected(403, { headers: { origin: "" } });
    await expectRejected(403, { headers: { origin: "https://other.example.com" } });
    expect(limit).not.toHaveBeenCalled();
  });

  it("rejects a declared size one byte over the budget before counting it", async () => {
    await expectRejected(413, { headers: { "Content-Length": String(maxBytes + 1) } });
    expect(limit).not.toHaveBeenCalled();
  });

  it("rejects a streamed body one byte over the budget without a length", async () => {
    const chunks = [new Uint8Array(maxBytes), new Uint8Array(1), new Uint8Array(1)];
    const cancel = vi.fn();
    const body = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          const chunk = chunks.shift();
          if (chunk) controller.enqueue(chunk);
          else controller.close();
        },
        cancel,
      },
      { highWaterMark: 0 },
    );
    await expectRejected(413, { body });
    expect(cancel).toHaveBeenCalledOnce();
    expect(chunks).toHaveLength(1);
  });

  it("answers 429 with retry guidance when the quota is used up", async () => {
    limit.mockResolvedValue({ success: false });
    const response = await expectRejected(429);
    expect(response.headers.get("Retry-After")).toBe("60");
  });

  it("answers 503 when the limiter fails, is not bound or has no client IP", async () => {
    limit.mockRejectedValue(new Error("limiter down"));
    await expectRejected(503);
    env[RATE_LIMITS[group].binding] = undefined;
    await expectRejected(503);
    env[RATE_LIMITS[group].binding] = { limit };
    limit.mockClear();
    await expectRejected(503, { headers: { "CF-Connecting-IP": "" } });
    expect(limit).not.toHaveBeenCalled();
  });
});

describe("admitted requests", () => {
  it("uses the local auth origin and a fixed key in local development", async () => {
    env.VITE_DEPLOY_STAGE = "dev";
    env.SITE_URL = "https://albatross-society.com";
    const headers = { "CF-Connecting-IP": "" };
    expect((await call("/api/inquiries", { ...post(inquiry), headers })).status).toBe(201);
    expect(limit).toHaveBeenCalledExactlyOnceWith({ key: "local" });
  });

  it("saves an inquiry without its form checks and keeps mail in the background", async () => {
    const waitUntil = vi.fn<(task: Promise<unknown>) => void>();
    const response = await call("/api/inquiries", post(inquiry), waitUntil);
    expect(response.status).toBe(201);
    const { id } = await readJson(response, InquiryCreatedResponseSchema);
    const row = sqlite.db.prepare("SELECT * FROM inquiries WHERE id = ?").get(id);
    expect(row).toMatchObject({ name: "Jane Golfer", message: "Autumn in Portugal." });
    expect(row).not.toHaveProperty("website");
    expect(waitUntil).toHaveBeenCalledOnce();
    await waitUntil.mock.calls[0]?.[0];
    expect(send).toHaveBeenCalledOnce();
  });

  it("answers 400 to malformed input and changes nothing", async () => {
    const id = String(sqlite.db.prepare("SELECT id FROM inquiries").get()?.id);
    const alt = { en: "Hero", "zh-Hans": "Hero", "zh-Hant": "Hero" };
    const malformed: readonly (readonly [string, string, unknown])[] = [
      ["POST", "/api/inquiries", { ...inquiry, email: "nobody" }],
      ["PATCH", `/api/admin/inquiries/${id}`, { status: "unknown" }],
      ["POST", "/api/admin/journeys", { ...ACROSS_IBERIA_JOURNEY, slug: "new", stops: [{}] }],
      ["PUT", "/api/admin/journeys/across-iberia", { ...ACROSS_IBERIA_JOURNEY, map: null }],
      ["PUT", "/api/admin/site-media/home.hero", { imageUrl: "javascript:alert(1)", alt }],
      ["POST", "/api/admin/media", { file: "not a form" }],
    ];
    const before = snapshot();
    for (const [method, path, valid] of malformed) {
      for (const body of [JSON.stringify(valid), "[]", "null", "{"]) {
        // oxlint-disable-next-line no-await-in-loop -- The requests share one database.
        const response = await call(path, { method, body });
        expect([method, path, body, response.status]).toEqual([method, path, body, 400]);
        // oxlint-disable-next-line no-await-in-loop -- The answer has already arrived.
        expect(await response.json()).toEqual(failureBody);
      }
    }
    expect(snapshot()).toEqual(before);
  });

  it("saves nothing when a form check fails", async () => {
    const before = snapshot();
    expect((await call("/api/inquiries", post({ ...inquiry, elapsedMs: 2999 }))).status).toBe(400);
    expect((await call("/api/inquiries", post({ ...inquiry, website: "x" }))).status).toBe(400);
    expect(snapshot()).toEqual(before);
  });

  it("still denies an admin update without a session", async () => {
    const id = sqlite.db.prepare("SELECT id FROM inquiries").get()?.id;
    const update = { method: "PATCH", body: JSON.stringify({ status: "contacted" }) };
    const path = `/api/admin/inquiries/${String(id)}`;
    const before = snapshot();
    const denied = await call(path, { ...update, headers: { cookie: "" } });
    expect(denied.status).toBe(401);
    expect(snapshot()).toEqual(before);
    expect((await call(path, update)).status).toBe(200);
    expect((await call(path, { method: "DELETE" })).status).toBe(200);
  });

  it("shows staff each notification state, and null for an inquiry without a job", async () => {
    const list = async () => {
      const response = await call("/api/admin/inquiries");
      const { inquiries } = await readJson(response, InquiriesResponseSchema);
      return inquiries.map((item) => item.notification);
    };
    expect(await list()).toEqual([{ state: "sent", attempts: 1, lastError: null }]);
    for (const state of ["pending", "sending", "uncertain", "failed"]) {
      sqlite.db
        .prepare("UPDATE inquiry_notifications SET state = ?, attempts = 2, last_error = 'E_X'")
        .run(state);
      // oxlint-disable-next-line no-await-in-loop -- Each state is stored before it is listed.
      expect(await list()).toEqual([{ state, attempts: 2, lastError: "E_X" }]);
    }
    sqlite.db.exec("DELETE FROM inquiry_notifications");
    expect(await list()).toEqual([null]);

    const denied = await call("/api/admin/inquiries", { headers: { cookie: "" } });
    expect(denied.status).toBe(401);
    expect(await denied.text()).not.toContain("notification");
  });

  it("accepts an upload of exactly 10 MiB", async () => {
    expect((await call("/api/admin/media", upload(MAX_MEDIA_FILE_SIZE))).status).toBe(201);
    expect(bucket.put.mock.calls[0]?.[1].byteLength).toBe(MAX_MEDIA_FILE_SIZE);
  });

  it("does not count reads", async () => {
    expect((await call("/api/admin/inquiries", { headers: { origin: "" } })).status).toBe(200);
    expect(limit).not.toHaveBeenCalled();
  });
});

describe("addresses", () => {
  it.each([
    ["GET", "/api/journeys//", 200],
    ["GET", "/api/admin/inquiries?status=new&status=other", 200],
    ["GET", "/api/admin/inquiries?status=other&status=new", 400],
    ["GET", "/api/admin/journeys/%zz", 404],
    ["GET", "/api/media/%zz", 400],
    ["GET", "/api/media/missing.webp?w=1&w=2", 404],
    ["OPTIONS", "/api/journeys", 405],
    ["PUT", "/api/inquiries", 405],
    ["DELETE", "/api/admin/journeys", 405],
    ["GET", "/API/journeys", 404],
    ["GET", "/api//journeys", 404],
    ["GET", "/api/%6Aourneys", 404],
    ["GET", "/api/admin", 404],
  ])("%s %s answers %i", async (method, path, status) => {
    const response = await call(path, { method });
    expect(response.status).toBe(status);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    if (status !== 200) expect(await response.json()).toEqual(failureBody);
  });

  it("answers HEAD like GET without a body", async () => {
    for (const path of ["/api/journeys", "/api/auth/me", "/api/admin/media"]) {
      // oxlint-disable-next-line no-await-in-loop -- Each address is compared before the next.
      const [head, get] = await Promise.all([call(path, { method: "HEAD" }), call(path)]);
      expect([head.status, Object.fromEntries(head.headers)]).toEqual([
        get.status,
        Object.fromEntries(get.headers),
      ]);
      // oxlint-disable-next-line no-await-in-loop -- The answer has already arrived.
      expect(await head.text()).toBe("");
    }
  });
});
