import type { D1Database, R2Bucket, RateLimit } from "@cloudflare/workers-types";
import { ConfigProvider, Effect } from "effect";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { WebsiteEnv } from "../../../../infra/alchemy.run.ts";
import {
  DEFAULT_SITE_URL,
  DEFAULT_STAGE,
  SiteConfig,
  SiteConfigLive,
  extractD1Binding,
  extractR2Binding,
  extractRateLimitBinding,
  extractRuntimeEnv,
  getAuthConfig,
  getSiteConfigEffect,
  getSiteUrl,
} from "./env.ts";

describe("src/server/env", () => {
  it("returns defaults when env values are absent or empty", () => {
    const config = Effect.runSync(
      getSiteConfigEffect({
        SITE_URL: "",
        CUSTOM_DOMAIN: "",
        ALCHEMY_STAGE: "",
      }),
    );

    expect(config).toEqual({
      siteUrl: DEFAULT_SITE_URL,
      stage: DEFAULT_STAGE,
      customDomain: undefined,
    });
  });

  it("reads explicit SITE_URL, ALCHEMY_STAGE, and CUSTOM_DOMAIN and trims trailing slashes", () => {
    const config = Effect.runSync(
      getSiteConfigEffect({
        SITE_URL: "https://staging.albatross-society.com///",
        ALCHEMY_STAGE: "staging",
        CUSTOM_DOMAIN: "staging.albatross-society.com",
        ASSETS: { fetch: () => new Response("ok") },
      }),
    );

    expect(config).toEqual({
      siteUrl: "https://staging.albatross-society.com",
      stage: "staging",
      customDomain: "staging.albatross-society.com",
    });
  });

  it("derives siteUrl from CUSTOM_DOMAIN when SITE_URL is not set", () => {
    const config = Effect.runSync(
      getSiteConfigEffect({
        CUSTOM_DOMAIN: "example.albatross-society.com",
      }),
    );

    expect(config.siteUrl).toBe("https://example.albatross-society.com");
    expect(config.customDomain).toBe("example.albatross-society.com");
  });

  it("handles whitespace-only values safely", () => {
    const config = Effect.runSync(
      getSiteConfigEffect({
        SITE_URL: "   ",
        CUSTOM_DOMAIN: "  ",
        ALCHEMY_STAGE: "   ",
      }),
    );

    expect(config).toEqual({
      siteUrl: DEFAULT_SITE_URL,
      stage: DEFAULT_STAGE,
      customDomain: undefined,
    });
  });

  it("provides SiteConfig service via SiteConfigLive layer", () => {
    const program = Effect.gen(function* () {
      const config = yield* SiteConfig;
      return `${config.stage}:${config.siteUrl}`;
    });

    const result = Effect.runSync(
      program.pipe(
        Effect.provide(
          SiteConfigLive({
            SITE_URL: "https://albatross-society.com/",
            ALCHEMY_STAGE: "prod",
          }),
        ),
      ),
    );

    expect(result).toBe("prod:https://albatross-society.com");
  });

  it("respects an ambient Effect ConfigProvider when env is omitted", () => {
    const provider = ConfigProvider.fromEnvRecord({
      SITE_URL: "https://ambient.albatross-society.com",
      ALCHEMY_STAGE: "preview",
    });

    const config = Effect.runSync(
      getSiteConfigEffect().pipe(Effect.provide(ConfigProvider.layer(provider))),
    );

    expect(config).toEqual({
      siteUrl: "https://ambient.albatross-society.com",
      stage: "preview",
      customDomain: undefined,
    });
  });

  it("falls back to VITE_SITE_URL when SITE_URL is not set", () => {
    const config = Effect.runSync(
      getSiteConfigEffect({
        VITE_SITE_URL: "https://preview.albatross-society.com/",
      }),
    );

    expect(config.siteUrl).toBe("https://preview.albatross-society.com");
  });

  it("returns normalized siteUrl from getSiteUrl helper", () => {
    expect(getSiteUrl({ SITE_URL: "https://albatross-society.com/" })).toBe(
      "https://albatross-society.com",
    );
    expect(getSiteUrl({})).toBe(DEFAULT_SITE_URL);
  });

  it("extracts a D1Database binding when DB has a prepare method", () => {
    const fakeD1 = { prepare: () => ({}) } as unknown as D1Database;

    expect(extractD1Binding({ DB: fakeD1 })).toBe(fakeD1);
    expect(extractD1Binding({ DB: "not-a-d1-binding" })).toBeUndefined();
    expect(extractD1Binding({ DB: null })).toBeUndefined();
    expect(extractD1Binding({})).toBeUndefined();
    expect(extractD1Binding(undefined)).toBeUndefined();
  });

  it("extracts an R2Bucket binding when MEDIA has get, put, delete, and list methods", () => {
    const fakeR2 = {
      get: () => Promise.resolve(null),
      put: () => Promise.resolve(null),
      delete: () => Promise.resolve(),
      list: () => Promise.resolve({ objects: [], truncated: false, delimitedPrefixes: [] }),
    } as unknown as R2Bucket;

    expect(extractR2Binding({ MEDIA: fakeR2 })).toBe(fakeR2);
    expect(extractR2Binding({ MEDIA: { get: () => null } })).toBeUndefined();
    expect(extractR2Binding({ MEDIA: "not-an-r2-binding" })).toBeUndefined();
    expect(extractR2Binding({ MEDIA: null })).toBeUndefined();
    expect(extractR2Binding({})).toBeUndefined();
    expect(extractR2Binding(undefined)).toBeUndefined();
  });

  it("extracts Nitro Worker bindings from the request on API and middleware events", () => {
    const env = { DB: { prepare: () => ({}) }, ADMIN_EMAILS: "editor@example.org" };
    const request = Object.assign(new Request("https://example.org/admin"), {
      runtime: { cloudflare: { env } },
    });
    const runtime = extractRuntimeEnv({ request });
    expect(extractD1Binding(runtime)).toBe(env.DB);
    expect(getAuthConfig(runtime).adminEmails).toEqual(["editor@example.org"]);
  });

  it("normalizes the Better Auth origin and exact email allowlist", () => {
    const config = getAuthConfig({
      BETTER_AUTH_URL: "https://Example.com/",
      BETTER_AUTH_SECRET: " test-only ",
      GOOGLE_CLIENT_ID: " client-test ",
      GOOGLE_CLIENT_SECRET: " secret-test ",
      ADMIN_EMAILS: "Admin@Example.com, second@example.org , admin@example.com,,",
    });
    expect(config).toEqual({
      betterAuthUrl: "https://example.com",
      betterAuthSecret: "test-only",
      googleClientId: "client-test",
      googleClientSecret: "secret-test",
      adminEmails: ["admin@example.com", "second@example.org"],
    });
  });

  it("leaves missing auth configuration empty, including on localhost", () => {
    expect(
      getAuthConfig({ BETTER_AUTH_URL: "http://localhost:8787/", ADMIN_EMAILS: "  " }),
    ).toEqual({
      betterAuthUrl: "http://localhost:8787",
      betterAuthSecret: "",
      googleClientId: "",
      googleClientSecret: "",
      adminEmails: [],
    });
  });

  it.each([
    "",
    "invalid",
    "http://example.org",
    "https://example.org/path",
    "https://user@example.org",
  ])("rejects an invalid Better Auth origin %s", (url) => {
    expect(getAuthConfig({ BETTER_AUTH_URL: url }).betterAuthUrl).toBe("");
  });

  it("extracts rate-limit bindings by name and ignores anything else", () => {
    const limiter = { limit: async () => ({ success: true }) };
    expect(extractRateLimitBinding({ AUTH_RATE_LIMIT: limiter }, "AUTH_RATE_LIMIT")).toBe(limiter);
    expect(extractRateLimitBinding({ AUTH_RATE_LIMIT: {} }, "AUTH_RATE_LIMIT")).toBeUndefined();
    expect(extractRateLimitBinding(undefined, "AUTH_RATE_LIMIT")).toBeUndefined();
    expectTypeOf<WebsiteEnv["INQUIRY_RATE_LIMIT"]>().toEqualTypeOf<RateLimit>();
    expectTypeOf<WebsiteEnv["UPLOAD_RATE_LIMIT"]>().toEqualTypeOf<RateLimit>();
  });

  it("infers typed site and Better Auth bindings from WebsiteEnv", () => {
    expectTypeOf<WebsiteEnv["SITE_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["VITE_SITE_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["BETTER_AUTH_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["BETTER_AUTH_SECRET"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["GOOGLE_CLIENT_ID"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["GOOGLE_CLIENT_SECRET"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["ADMIN_EMAILS"]>().toEqualTypeOf<string>();
  });
});
