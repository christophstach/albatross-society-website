// @vitest-environment node

import type { StartRequestEvent } from "@solidjs/vite-plugin";
import { describe, expect, it } from "vitest";
import middlewares from "./middleware.ts";

const securityAndRobotsMiddleware = middlewares[0]!;

function createStartEvent(url: string, env?: Record<string, unknown>): StartRequestEvent {
  return {
    request: new Request(url),
    locals: {},
    response: { headers: new Headers() },
    ...(env ? { env } : {}),
  } as unknown as StartRequestEvent;
}

describe("security and non-production indexing middleware", () => {
  it("applies strict per-request nonce CSP and security headers on HTML responses", async () => {
    const event = createStartEvent("https://albatross-society.com/", {
      ALCHEMY_STAGE: "production",
      VITE_DEPLOY_STAGE: "production",
    });

    const response = await securityAndRobotsMiddleware(event, async () => {
      return new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    });

    const csp = response.headers.get("Content-Security-Policy") ?? "";
    expect(event.locals.cspNonce).toBeTruthy();
    expect(event.nonce).toEqual({ script: event.locals.cspNonce, style: false });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain(`script-src 'self' 'nonce-${event.locals.cspNonce}'`);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(response.headers.get("X-Robots-Tag")).toBeNull();
  });

  it.each([
    ["staging stage", "https://staging.albatross-society.com/", { ALCHEMY_STAGE: "staging" }],
    ["preview stage", "https://preview.albatross-society.com/", { ALCHEMY_STAGE: "preview" }],
    ["dev stage", "http://localhost:8787/", { ALCHEMY_STAGE: "dev" }],
    [
      "workers.dev host",
      "https://albatross-society-website-staging.example.workers.dev/",
      { ALCHEMY_STAGE: "production", VITE_DEPLOY_STAGE: "production" },
    ],
  ])("blocks indexing for %s", async (_label, url, env) => {
    const pageEvent = createStartEvent(url, env);
    const pageResponse = await securityAndRobotsMiddleware(pageEvent, async () => {
      return new Response("ok", { headers: { "Content-Type": "text/html" } });
    });
    expect(pageResponse.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const robotsEvent = createStartEvent(new URL("/robots.txt", url).href, env);
    const robotsResponse = await securityAndRobotsMiddleware(robotsEvent, async () => {
      return new Response("should not reach next");
    });
    expect(robotsResponse.status).toBe(200);
    expect(robotsResponse.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(await robotsResponse.text()).toBe("User-agent: *\nDisallow: /\n");
  });

  it("allows indexing and serves sitemap directive on production /robots.txt", async () => {
    const robotsEvent = createStartEvent("https://albatross-society.com/robots.txt", {
      ALCHEMY_STAGE: "production",
      VITE_DEPLOY_STAGE: "production",
      SITE_URL: "https://albatross-society.com",
    });

    const response = await securityAndRobotsMiddleware(robotsEvent, async () => {
      return new Response("should not reach next");
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Robots-Tag")).toBeNull();
    expect(await response.text()).toBe(
      "User-agent: *\nAllow: /\n\nSitemap: https://albatross-society.com/sitemap.xml\n",
    );
  });
});
