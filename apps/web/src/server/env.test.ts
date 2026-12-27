import { ConfigProvider, Effect } from "effect";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { WebsiteEnv } from "../../../../infra/alchemy.run.ts";
import {
  DEFAULT_SITE_URL,
  DEFAULT_STAGE,
  SiteConfig,
  SiteConfigLive,
  extractApiBinding,
  extractAssetsBinding,
  extractRuntimeEnv,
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

  it("extracts Worker bindings from the request on API and middleware events", () => {
    const env = { API: { fetch: async () => new Response("ok") } };
    const request = Object.assign(new Request("https://example.org/admin"), {
      runtime: { cloudflare: { env } },
    });
    expect(extractApiBinding(extractRuntimeEnv({ request }))).toBe(env.API);
    expect(extractApiBinding({ API: {} })).toBeUndefined();
    expect(extractApiBinding()).toBeUndefined();
    const assets = { fetch: async () => new Response("ok") };
    expect(extractAssetsBinding({ ASSETS: assets })).toBe(assets);
    expect(extractAssetsBinding({ ASSETS: {} })).toBeUndefined();
    expect(extractAssetsBinding()).toBeUndefined();
  });

  it("gives the website the API and public settings only", () => {
    expectTypeOf<keyof WebsiteEnv>().toEqualTypeOf<
      "API" | "ASSETS" | "VITE_DEPLOY_STAGE" | "SITE_URL" | "VITE_SITE_URL"
    >();
    expectTypeOf<WebsiteEnv["SITE_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["VITE_SITE_URL"]>().toEqualTypeOf<string>();
  });
});
