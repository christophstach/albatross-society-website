// @vitest-environment node

import { ConfigProvider, Effect } from "effect";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { WebsiteEnv } from "../../alchemy.run.ts";
import {
  DEFAULT_SITE_URL,
  DEFAULT_STAGE,
  SiteConfig,
  SiteConfigLive,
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

  it("infers typed SITE_URL and VITE_SITE_URL bindings from WebsiteEnv", () => {
    expectTypeOf<WebsiteEnv["SITE_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<WebsiteEnv["VITE_SITE_URL"]>().toEqualTypeOf<string>();
  });
});
