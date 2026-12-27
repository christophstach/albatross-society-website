import type {
  D1Database,
  ImagesBinding,
  ImageTransformationResult,
  R2Bucket,
  R2ObjectBody,
  RateLimit,
} from "@cloudflare/workers-types";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { ApiEnv } from "../../../../infra/alchemy.run.ts";
import {
  DEFAULT_SITE_URL,
  extractD1Binding,
  extractEmailBinding,
  extractImagesBinding,
  extractR2Binding,
  extractRateLimitBinding,
  getAuthConfig,
  getSiteUrl,
  type ImageService,
  type MediaBucket,
} from "./env.ts";

// Alchemy's types name these bindings as globals, which the package no longer declares. Without
// this, `ApiEnv` has them as `any` and the comparisons below accept everything.
declare global {
  type D1Database = import("@cloudflare/workers-types").D1Database;
  type R2Bucket = import("@cloudflare/workers-types").R2Bucket;
  type RateLimit = import("@cloudflare/workers-types").RateLimit;
}

describe("src/server/env", () => {
  it("reads the public website address for mail links", () => {
    expect(getSiteUrl({ SITE_URL: " https://staging.albatross-society.com/ " })).toBe(
      "https://staging.albatross-society.com",
    );
    expect(getSiteUrl({ SITE_URL: " " })).toBe(DEFAULT_SITE_URL);
    expect(getSiteUrl({})).toBe(DEFAULT_SITE_URL);
  });

  it("extracts a D1Database binding when DB has a prepare method", () => {
    const fakeD1 = { prepare: () => ({}) };

    expect(extractD1Binding({ DB: fakeD1 })).toBe(fakeD1);
    expect(extractD1Binding({ DB: "not-a-d1-binding" })).toBeUndefined();
    expect(extractD1Binding({ DB: null })).toBeUndefined();
    expect(extractD1Binding({})).toBeUndefined();
  });

  it("extracts an R2Bucket binding when MEDIA has get, put, delete, and list methods", () => {
    const fakeR2 = {
      get: () => Promise.resolve(null),
      put: () => Promise.resolve(null),
      delete: () => Promise.resolve(),
      list: () => Promise.resolve({ objects: [], truncated: false, delimitedPrefixes: [] }),
    };

    expect(extractR2Binding({ MEDIA: fakeR2 })).toBe(fakeR2);
    expect(extractR2Binding({ MEDIA: { get: () => null } })).toBeUndefined();
    expect(extractR2Binding({ MEDIA: "not-an-r2-binding" })).toBeUndefined();
    expect(extractR2Binding({ MEDIA: null })).toBeUndefined();
    expect(extractR2Binding({})).toBeUndefined();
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
    expectTypeOf<ApiEnv["INQUIRY_RATE_LIMIT"]>().toEqualTypeOf<RateLimit>();
    expectTypeOf<ApiEnv["UPLOAD_RATE_LIMIT"]>().toEqualTypeOf<RateLimit>();
  });

  it("extracts the mail and image bindings by method and ignores anything else", () => {
    const mail = { send: async () => ({ messageId: "message-1" }) };
    const images = { input: () => ({}) };
    expect(extractEmailBinding({ INQUIRY_EMAIL: mail })).toBe(mail);
    expect(extractImagesBinding({ IMAGES: images })).toBe(images);
    for (const malformed of [undefined, null, "binding", {}, { send: "now", input: true }]) {
      expect(extractEmailBinding({ INQUIRY_EMAIL: malformed })).toBeUndefined();
      expect(extractImagesBinding({ IMAGES: malformed })).toBeUndefined();
    }
  });

  it("describes the media bindings as Cloudflare does, except for its stream and response", () => {
    type CloudflareStream = R2ObjectBody["body"];
    type CloudflareResponse = ReturnType<ImageTransformationResult["response"]>;
    expectTypeOf<R2Bucket>().toExtend<MediaBucket<CloudflareStream>>();
    expectTypeOf<ImagesBinding>().toExtend<ImageService<CloudflareStream, CloudflareResponse>>();
  });

  it("gives the API every private binding", () => {
    expectTypeOf<ApiEnv["DB"]>().toEqualTypeOf<D1Database>();
    expectTypeOf<ApiEnv["MEDIA"]>().toEqualTypeOf<R2Bucket>();
    expectTypeOf<ApiEnv["SITE_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<ApiEnv["BETTER_AUTH_URL"]>().toEqualTypeOf<string>();
    expectTypeOf<ApiEnv["BETTER_AUTH_SECRET"]>().toEqualTypeOf<string>();
    expectTypeOf<ApiEnv["GOOGLE_CLIENT_ID"]>().toEqualTypeOf<string>();
    expectTypeOf<ApiEnv["GOOGLE_CLIENT_SECRET"]>().toEqualTypeOf<string>();
    expectTypeOf<ApiEnv["ADMIN_EMAILS"]>().toEqualTypeOf<string>();
  });
});
