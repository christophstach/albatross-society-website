// @vitest-environment node

import type { D1Database, R2Bucket } from "@cloudflare/workers-types";
import { ConfigProvider, Effect } from "effect";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { WebsiteEnv } from "../../alchemy.run.ts";
import {
  DEFAULT_SITE_URL,
  DEFAULT_STAGE,
  SiteConfig,
  SiteConfigLive,
  extractD1Binding,
  extractR2Binding,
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
        SITE_URL: "https://staging.albatross-society.org///",
        ALCHEMY_STAGE: "staging",
        CUSTOM_DOMAIN: "staging.albatross-society.org",
        ASSETS: { fetch: () => new Response("ok") },
      }),
    );

    expect(config).toEqual({
      siteUrl: "https://staging.albatross-society.org",
      stage: "staging",
      customDomain: "staging.albatross-society.org",
    });
  });

  it("derives siteUrl from CUSTOM_DOMAIN when SITE_URL is not set", () => {
    const config = Effect.runSync(
      getSiteConfigEffect({
        CUSTOM_DOMAIN: "example.albatross-society.org",
      }),
    );

    expect(config.siteUrl).toBe("https://example.albatross-society.org");
    expect(config.customDomain).toBe("example.albatross-society.org");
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
            SITE_URL: "https://albatross-society.org/",
            ALCHEMY_STAGE: "prod",
          }),
        ),
      ),
    );

    expect(result).toBe("prod:https://albatross-society.org");
  });

  it("respects an ambient Effect ConfigProvider when env is omitted", () => {
    const provider = ConfigProvider.fromEnvRecord({
      SITE_URL: "https://ambient.albatross-society.org",
      ALCHEMY_STAGE: "preview",
    });

    const config = Effect.runSync(
      getSiteConfigEffect().pipe(Effect.provide(ConfigProvider.layer(provider))),
    );

    expect(config).toEqual({
      siteUrl: "https://ambient.albatross-society.org",
      stage: "preview",
      customDomain: undefined,
    });
  });

  it("falls back to VITE_SITE_URL when SITE_URL is not set", () => {
    const config = Effect.runSync(
      getSiteConfigEffect({
        VITE_SITE_URL: "https://preview.albatross-society.org/",
      }),
    );

    expect(config.siteUrl).toBe("https://preview.albatross-society.org");
  });

  it("returns normalized siteUrl from getSiteUrl helper", () => {
    expect(getSiteUrl({ SITE_URL: "https://albatross-society.org/" })).toBe(
      "https://albatross-society.org",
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

  it("parses and normalizes Cloudflare Access auth configuration from env", () => {
    expect(
      getAuthConfig({
        CF_ACCESS_TEAM_DOMAIN: "  https://albatross.cloudflareaccess.com///  ",
        CF_ACCESS_AUD: "  aud-tag-123  ",
        DEV_ADMIN_EMAIL: "  dev@localhost  ",
      }),
    ).toEqual({
      cfAccessTeamDomain: "albatross.cloudflareaccess.com",
      cfAccessAud: "aud-tag-123",
      devAdminEmail: "dev@localhost",
    });
  });

  it("returns empty auth configuration when auth env values are absent or blank", () => {
    expect(
      getAuthConfig({
        CF_ACCESS_TEAM_DOMAIN: "   ",
        CF_ACCESS_AUD: "",
        DEV_ADMIN_EMAIL: "   ",
      }),
    ).toEqual({
      cfAccessTeamDomain: undefined,
      cfAccessAud: undefined,
      devAdminEmail: undefined,
    });
  });

  it("infers typed SITE_URL, VITE_SITE_URL, CF_ACCESS_TEAM_DOMAIN, and CF_ACCESS_AUD bindings from WebsiteEnv", () => {
    expectTypeOf<WebsiteEnv["SITE_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["VITE_SITE_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["CF_ACCESS_TEAM_DOMAIN"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["CF_ACCESS_AUD"]>().toEqualTypeOf<string>();
  });
});
