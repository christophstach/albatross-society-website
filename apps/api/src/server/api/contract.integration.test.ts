import { OPERATIONS } from "@albatross/contracts/operations";
import {
  InquiriesResponseSchema,
  MediaAssetResponseSchema,
  SignInResponseSchema,
} from "@albatross/contracts/schemas";
import { HttpApi } from "effect/http-api";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { approvedAdminEmails } from "../approved-admins.ts";
import { MAX_MEDIA_FILE_SIZE, resetInMemoryMediaStore } from "../media.ts";
import { RATE_LIMITS } from "../rate-limits.ts";
import { readJson } from "../response.mock.ts";
import { createSqliteD1 } from "../sqlite-d1.mock.ts";
import { ServerApi } from "./api.ts";
import { handleApi } from "./router.ts";

const origin = "https://example.com";
const fixtureFile = "../../../../../packages/contracts/fixtures/responses.json";

/** Response headers that callers or caches rely on. */
const RECORDED_HEADERS = [
  "content-type",
  "cache-control",
  "etag",
  "location",
  "retry-after",
  "x-retry-after",
  "vary",
  "x-content-type-options",
];

const text = (value: string) => ({ en: value, "zh-Hans": `${value} 简`, "zh-Hant": `${value} 繁` });

const journey = {
  slug: "sample-coast",
  status: "published",
  featured: true,
  sortOrder: 1,
  region: text("Region"),
  duration: text("Duration"),
  season: text("Season"),
  groupSize: text("Group"),
  eyebrow: text("Eyebrow"),
  title: text("Sample Coast"),
  subtitle: text("Subtitle"),
  summary: text("Summary"),
  mapEyebrow: text("Map eyebrow"),
  mapHeading: text("Map heading"),
  mapIntro: text("Map intro"),
  metaTitle: text("Meta title"),
  metaDescription: text("Meta description"),
  touristTypes: ["Golfers"],
  stops: [
    {
      id: "stop-1",
      number: text("1"),
      region: text("Stop region"),
      title: text("Stop title"),
      summary: text("Stop summary"),
      golf: text("Golf"),
      culture: text("Culture"),
      stay: text("Stay"),
      image: { url: "/images/sample.webp", srcSet: "/images/sample.webp 640w" },
    },
  ],
  inclusions: [{ id: "inclusion-1", title: text("Inclusion"), body: text("Inclusion body") }],
  map: {
    viewBox: "0 0 10 10",
    landmassPath: "M0 0",
    islandPaths: ["M1 1"],
    borderPaths: ["M2 2"],
    coordinateLabels: [
      { x: 1, y: 2.5, text: "40°N", anchor: "start" },
      { x: 3, y: 4, text: "8°W" },
    ],
    routeCurvePath: "M3 3",
    routeLength: 12.5,
    stops: [
      { stopId: "stop-1", x: 1, y: 2, labelX: 3, labelY: 4, labelAnchor: "end", progress: 0.5 },
    ],
    ariaLabel: text("Map"),
  },
  coverImage: { url: "/api/media/cover.webp", key: "cover.webp", alt: text("Cover") },
};

const inquiry = {
  name: "Test Traveler",
  email: "traveler@example.com",
  journeySlug: "sample-coast",
  groupSize: "couple",
  preferredSeason: "spring",
  message: "Synthetic message.",
  locale: "zh-Hant",
  website: "",
  elapsedMs: 3000,
};

let sqlite: ReturnType<typeof createSqliteD1>;
let env: Record<string, unknown>;
let cookie = "";
const recorded: unknown[] = [];

async function call(path: string, init: RequestInit = {}) {
  const headers = new Headers({ origin, "CF-Connecting-IP": "192.0.2.1", cookie });
  for (const [name, value] of new Headers(init.headers)) headers.set(name, value);
  return handleApi(new Request(origin + path, { ...init, headers }), env);
}

/** Replaces values that differ between runs and the configured staff address. */
function sanitize(value: string): string {
  return value
    .replaceAll(approvedAdminEmails[0] ?? "", "admin@example.com")
    .replaceAll(/"id":"\w{32}"/g, '"id":"user-1"')
    .replaceAll(/(state|code_challenge|scope)=[^&"]+/g, "$1=test");
}

async function record(operation: string, name: string, path: string, init: RequestInit = {}) {
  const response = await call(path, init);
  const body = await response.clone().text();
  const json = body !== "" && response.headers.get("content-type")?.includes("json");
  const answer: unknown = json ? JSON.parse(sanitize(body)) : undefined;
  recorded.push({
    operation,
    name,
    request: {
      method: init.method ?? "GET",
      path: sanitize(path),
      ...(typeof init.body === "string" ? { body: init.body } : {}),
    },
    response: {
      status: response.status,
      headers: Object.fromEntries(
        RECORDED_HEADERS.flatMap((header) => {
          const value = response.headers.get(header);
          return value === null ? [] : [[header, sanitize(value)]];
        }),
      ),
      setsCookies: response.headers.getSetCookie().map((value) => value.split("=")[0]),
      ...(json ? { json: answer } : { bytes: body.length }),
    },
  });
  return response;
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  body: typeof body === "string" ? body : JSON.stringify(body),
});

function upload(size: number, type = "image/webp"): RequestInit {
  const body = new FormData();
  body.append("file", new File([new Uint8Array(size)], "Sample Photo.webp", { type }));
  return { method: "POST", body };
}

async function callback(name: string, outcome: "code" | "cancelled", email?: string) {
  const started = await call("/api/auth/sign-in/google", { method: "POST" });
  const { url } = await readJson(started, SignInResponseSchema);
  const state = new URL(url).searchParams.get("state");
  const profile = { sub: `google-${name}`, name: "Test Admin", email, email_verified: true };
  vi.stubGlobal("fetch", async () =>
    Response.json({
      access_token: "test",
      token_type: "Bearer",
      expires_in: 3600,
      id_token: `e30.${Buffer.from(JSON.stringify(profile)).toString("base64url")}.test`,
    }),
  );
  const query = outcome === "code" ? "code=test" : "error=access_denied";
  return record("googleCallback", name, `/api/auth/callback/google?state=${state}&${query}`, {
    headers: {
      cookie: started.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; "),
    },
  });
}

beforeEach(() => {
  let id = 0;
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-02T03:04:05.678Z") });
  vi.spyOn(crypto, "randomUUID").mockImplementation(() => {
    id += 1;
    return `${String(id).padStart(8, "0")}-0000-4000-8000-000000000000`;
  });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  resetInMemoryMediaStore();
  sqlite = createSqliteD1();
  env = {
    DB: sqlite.DB,
    INQUIRY_EMAIL: { send: async () => ({ messageId: "message-1" }) },
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: "test-secret-with-at-least-32-characters",
    ADMIN_EMAILS: approvedAdminEmails.join(","),
    GOOGLE_CLIENT_ID: "test-client",
    GOOGLE_CLIENT_SECRET: "test-client-secret",
    VITE_DEPLOY_STAGE: "production",
  };
  for (const { binding } of Object.values(RATE_LIMITS)) {
    env[binding] = { limit: async () => ({ success: true }) };
  }
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sqlite.db.close();
});

/** Records one request with some bindings replaced. */
async function withEnv(changes: Record<string, unknown>, run: () => Promise<unknown>) {
  const original = env;
  env = { ...env, ...changes };
  await run();
  env = original;
}

const exhausted = { limit: async () => ({ success: false }) };

interface Address {
  readonly method: string;
  readonly path: string;
}

/** Addresses that only one side knows. HEAD is left out, because every GET answers it. */
function findUncovered(routes: readonly Address[], operations: readonly Address[]) {
  const list = (addresses: readonly Address[]) =>
    addresses.map(({ method, path }) => `${method} ${path}`);
  const [served, described] = [list(routes), list(operations)];
  return {
    withoutContract: served.filter((address) => !described.includes(address)),
    withoutRoute: described.filter((address) => !served.includes(address)),
  };
}

it("has a contract for every route, and a route for every contract", () => {
  const routes: Address[] = [];
  HttpApi.reflect(ServerApi, {
    onGroup: () => undefined,
    onEndpoint: ({ endpoint: { method, path } }) => routes.push({ method, path }),
  });
  const operations = Object.values(OPERATIONS);
  expect(routes).toHaveLength(operations.length);
  expect(findUncovered(routes, operations)).toEqual({ withoutContract: [], withoutRoute: [] });

  // Every single missing definition is noticed, on either side.
  for (const [index, { method, path }] of operations.entries()) {
    expect(findUncovered(routes, operations.toSpliced(index, 1)).withoutContract).toEqual([
      `${method} ${path}`,
    ]);
  }
  for (const [index, { method, path }] of routes.entries()) {
    expect(findUncovered(routes.toSpliced(index, 1), operations).withoutRoute).toEqual([
      `${method} ${path}`,
    ]);
  }
});

// The recording is the wire format. A changed file means callers see something different.
// It sends about 80 requests, which takes longer than the default limit on a busy machine.
it("answers every operation as recorded", { timeout: 30_000 }, async () => {
  // Authentication
  await record("signInWithGoogle", "started", "/api/auth/sign-in/google", { method: "POST" });
  await record("signInWithGoogle", "foreign origin", "/api/auth/sign-in/google", {
    method: "POST",
    headers: { origin: "https://other.example.com" },
  });
  await withEnv({ [RATE_LIMITS.auth.binding]: exhausted }, () =>
    record("signInWithGoogle", "quota used up", "/api/auth/sign-in/google", { method: "POST" }),
  );
  await withEnv({ GOOGLE_CLIENT_ID: "" }, () =>
    record("signInWithGoogle", "not configured", "/api/auth/sign-in/google", { method: "POST" }),
  );
  await callback("cancelled", "cancelled");
  await callback("not approved", "code", "unapproved@example.com");
  const signedIn = await callback("signed in", "code", approvedAdminEmails[0]);
  await withEnv({ DB: undefined }, () =>
    record("googleCallback", "database missing", "/api/auth/callback/google?state=x&code=test"),
  );
  await record("getCurrentAdmin", "no session", "/api/auth/me");
  cookie =
    signedIn.headers
      .getSetCookie()
      .find((value) => value.includes("session_token="))
      ?.split(";")[0] ?? "";
  await record("getCurrentAdmin", "signed in", "/api/auth/me");
  await withEnv({ ADMIN_EMAILS: "other@example.com" }, () =>
    record("getCurrentAdmin", "removed admin", "/api/auth/me"),
  );
  await withEnv({ DB: undefined }, () =>
    record("getCurrentAdmin", "database missing", "/api/auth/me"),
  );

  // Admin journeys. The built-in journey is replaced by a synthetic one.
  await record("createJourney", "created", "/api/admin/journeys", send("POST", journey));
  await record("deleteJourney", "deleted", "/api/admin/journeys/across-iberia", {
    method: "DELETE",
  });
  await record("deleteJourney", "missing", "/api/admin/journeys/across-iberia", {
    method: "DELETE",
  });
  await record("createJourney", "slug taken", "/api/admin/journeys", send("POST", journey));
  await record("createJourney", "invalid JSON", "/api/admin/journeys", send("POST", "{"));
  await record("createJourney", "invalid slug", "/api/admin/journeys", {
    ...send("POST", { ...journey, slug: "Not A Slug" }),
  });
  const { coverImage: _coverImage, ...withoutCover } = journey;
  await call(
    "/api/admin/journeys",
    send("POST", { ...withoutCover, slug: "sample-draft", status: "draft", sortOrder: 2 }),
  );
  await record("listJourneys", "all statuses", "/api/admin/journeys");
  await record("getJourney", "found", "/api/admin/journeys/sample-coast");
  await record("getJourney", "missing", "/api/admin/journeys/unknown");
  await record(
    "updateJourney",
    "updated",
    "/api/admin/journeys/sample-coast",
    send("PUT", { ...journey, featured: false }),
  );
  await record(
    "updateJourney",
    "slug taken",
    "/api/admin/journeys/sample-coast",
    send("PUT", { ...journey, slug: "sample-draft" }),
  );
  await record(
    "updateJourney",
    "missing",
    "/api/admin/journeys/unknown",
    send("PUT", { ...journey, slug: "unknown" }),
  );
  await record(
    "updateJourney",
    "missing field",
    "/api/admin/journeys/sample-coast",
    send("PUT", { slug: "sample-coast" }),
  );

  // Public journeys
  await record("listPublicJourneys", "without drafts", "/api/journeys");
  await record("listPublicJourneys", "headers only", "/api/journeys", { method: "HEAD" });
  await record("listPublicJourneys", "wrong method", "/api/journeys", { method: "POST" });

  // Inquiries
  await record("createInquiry", "created", "/api/inquiries", send("POST", inquiry));
  await record("createInquiry", "invalid JSON", "/api/inquiries", send("POST", "{"));
  await record("createInquiry", "too fast", "/api/inquiries", {
    ...send("POST", { ...inquiry, elapsedMs: 10 }),
  });
  await record("createInquiry", "foreign origin", "/api/inquiries", {
    ...send("POST", inquiry),
    headers: { origin: "https://other.example.com" },
  });
  await record("createInquiry", "too large", "/api/inquiries", {
    ...send("POST", inquiry),
    headers: { "Content-Length": "40000" },
  });
  await withEnv({ [RATE_LIMITS.inquiry.binding]: exhausted }, () =>
    record("createInquiry", "quota used up", "/api/inquiries", send("POST", inquiry)),
  );
  await withEnv({ [RATE_LIMITS.inquiry.binding]: undefined }, () =>
    record("createInquiry", "limiter missing", "/api/inquiries", send("POST", inquiry)),
  );
  await withEnv({ DB: undefined }, () =>
    record("createInquiry", "database missing", "/api/inquiries", send("POST", inquiry)),
  );
  await record("listInquiries", "with notification", "/api/admin/inquiries?status=new");
  const { inquiries } = await readJson(await call("/api/admin/inquiries"), InquiriesResponseSchema);
  const id = inquiries[0]?.id ?? "";
  sqlite.db.exec("DELETE FROM inquiry_notifications");
  await record("listInquiries", "before notifications existed", "/api/admin/inquiries");
  await record("listInquiries", "unknown status", "/api/admin/inquiries?status=other");
  const changes = { status: "contacted", adminNotes: "Synthetic note." };
  await record("updateInquiry", "updated", `/api/admin/inquiries/${id}`, send("PATCH", changes));
  await record("updateInquiry", "nothing to change", `/api/admin/inquiries/${id}`, {
    ...send("PATCH", {}),
  });
  await record("updateInquiry", "missing", "/api/admin/inquiries/x", send("PATCH", changes));
  sqlite.db.exec("UPDATE inquiries SET created_at = 'broken'");
  await record("listInquiries", "unreadable row", "/api/admin/inquiries");
  await record("deleteInquiry", "deleted", `/api/admin/inquiries/${id}`, { method: "DELETE" });
  await record("deleteInquiry", "missing", `/api/admin/inquiries/${id}`, { method: "DELETE" });

  // Media library
  const uploaded = await record("uploadMedia", "uploaded", "/api/admin/media", upload(16));
  const { asset } = await readJson(uploaded, MediaAssetResponseSchema);
  await record("uploadMedia", "unsupported type", "/api/admin/media", upload(16, "image/gif"));
  await record("uploadMedia", "not a form", "/api/admin/media", send("POST", "{}"));
  await record("uploadMedia", "too large", "/api/admin/media", upload(MAX_MEDIA_FILE_SIZE + 1));
  await record("listMedia", "with asset", "/api/admin/media");
  await record("getMedia", "original", asset.url);
  await record("getMedia", "headers only", asset.url, { method: "HEAD" });
  const etag = (await call(asset.url)).headers.get("etag") ?? "";
  await record("getMedia", "not modified", asset.url, { headers: { "If-None-Match": etag } });
  const image = {
    input: () => ({
      output: async () => ({
        contentType: () => "image/webp",
        response: (init: ResponseInit) => new Response(new Uint8Array(4), init),
      }),
    }),
  };
  await withEnv({ IMAGES: image }, () =>
    record("getMedia", "resized", `${asset.url}?q=80`, { headers: { accept: "image/webp" } }),
  );
  await record("getMedia", "invalid key", "/api/media/key.txt");
  await record("getMedia", "missing", "/api/media/missing.webp");
  await record("deleteMedia", "deleted", `/api/admin/media/${asset.key}`, { method: "DELETE" });
  await record("deleteMedia", "missing", `/api/admin/media/${asset.key}`, { method: "DELETE" });
  await record("deleteMedia", "invalid key", "/api/admin/media/key.txt", { method: "DELETE" });

  // Site images
  const slot = "/api/admin/site-media/home.hero";
  const siteImage = {
    imageUrl: "/api/media/hero.webp",
    imageKey: "hero.webp",
    alt: text("Hero"),
  };
  await record("updateSiteMedia", "updated", slot, send("PUT", siteImage));
  await record("updateSiteMedia", "unsafe address", slot, {
    ...send("PUT", { ...siteImage, imageUrl: "javascript:alert(1)" }),
  });
  await record("updateSiteMedia", "unknown slot", "/api/admin/site-media/other", {
    ...send("PUT", siteImage),
  });
  await record("listSiteMedia", "one customized slot", "/api/admin/site-media");
  await record("getPublicSiteMedia", "one customized slot", "/api/site-media");
  await record("resetSiteMedia", "reset", slot, { method: "DELETE" });
  await record("resetSiteMedia", "unknown slot", "/api/admin/site-media/other", {
    method: "DELETE",
  });

  await record("logout", "foreign origin", "/api/auth/logout", {
    method: "POST",
    headers: { origin: "https://other.example.com" },
  });
  await record("logout", "signed out", "/api/auth/logout", { method: "POST" });
  await record("listJourneys", "signed out", "/api/admin/journeys");
  await record("signInWithGoogle", "fifth start", "/api/auth/sign-in/google", { method: "POST" });
  await record("signInWithGoogle", "limited by Better Auth", "/api/auth/sign-in/google", {
    method: "POST",
  });

  await expect(`${JSON.stringify(recorded, null, 2)}\n`).toMatchFileSnapshot(fixtureFile);
});
