import type { StartRequestEvent } from "@solidjs/vite-plugin";
import { commitEventResponse } from "@solidjs/web";
import { assert, describe, expect, it } from "vitest";
import { SUPPORTED_LOCALES, localizePath } from "./i18n/index.ts";
import middlewares from "./middleware.ts";

const [securityAndRobotsMiddleware, removeTrailingSlash] = middlewares;
assert(securityAndRobotsMiddleware && removeTrailingSlash, "The site has no middleware.");

function createStartEvent(url: string, env?: Record<string, unknown>): StartRequestEvent {
  return {
    request: new Request(url),
    locals: {},
    response: { headers: new Headers() },
    ...(env ? { env } : {}),
  };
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

  it.each(SUPPORTED_LOCALES)("sends one policy with a fresh nonce per %s page", async (locale) => {
    const request = async (host: string, stage: string) => {
      const url = new URL(localizePath("/journeys", locale), host).href;
      const event = createStartEvent(url, { ALCHEMY_STAGE: stage, VITE_DEPLOY_STAGE: stage });
      const page = await securityAndRobotsMiddleware(
        event,
        async () => new Response("<!doctype html>", { headers: { "Content-Type": "text/html" } }),
      );
      const { headers } = commitEventResponse(page, event);
      const policy = headers.get("Content-Security-Policy") ?? "";
      // Several policies would arrive joined in one value, repeating every directive.
      expect(policy.match(/default-src/g)).toHaveLength(1);
      const nonces = [...policy.matchAll(/'nonce-([^']+)'/g)].map((match) => match[1]);
      expect(nonces).toEqual([event.locals.cspNonce]);
      return { nonce: nonces[0], robots: headers.get("X-Robots-Tag") };
    };

    const first = await request("https://albatross-society.com", "production");
    const second = await request("https://albatross-society.com", "production");
    const staging = await request("https://staging.albatross-society.com", "staging");
    expect(new Set([first.nonce, second.nonce, staging.nonce]).size).toBe(3);
    expect([first.robots, second.robots, staging.robots]).toEqual([
      null,
      null,
      "noindex, nofollow",
    ]);
  });

  it("keeps the single static policy of an asset forwarded by the Worker", async () => {
    const event = createStartEvent(
      "https://staging.albatross-society.com/images/og/covers/journeys-v1/missing.webp.jpg",
      { ALCHEMY_STAGE: "staging" },
    );
    const policy = "default-src 'self'; script-src 'none'";
    const asset = await securityAndRobotsMiddleware(
      event,
      async () =>
        new Response("cover", {
          headers: {
            "Content-Type": "image/jpeg",
            "Content-Security-Policy": policy,
            "X-Robots-Tag": "noindex, nofollow",
          },
        }),
    );

    const { headers } = commitEventResponse(asset, event);
    expect(headers.get("Content-Security-Policy")).toBe(policy);
    expect(headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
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

const visit = (path: string, init?: RequestInit) =>
  removeTrailingSlash(
    {
      ...createStartEvent("https://albatross-society.com/"),
      request: new Request("https://albatross-society.com" + path, init),
    },
    async () => new Response("page"),
  );

describe("addresses with a trailing slash", () => {
  it.each([
    ["/about/", "/about"],
    ["/zh-hans/", "/zh-hans"],
    ["/journeys/across-iberia//?faq=2", "/journeys/across-iberia?faq=2"],
    ["/admin/", "/admin"],
    ["//other.example/", "/other.example"],
    ["//", "/"],
  ])("sends %s to %s", async (path, location) => {
    const response = await visit(path);
    expect(response.status).toBe(308);
    expect(response.headers.get("Location")).toBe(location);
  });

  it("leaves other addresses, the API, and submissions alone", async () => {
    for (const path of ["/", "/about", "/about?next=/", "/api/journeys/"]) {
      // oxlint-disable-next-line no-await-in-loop -- Each address is checked by itself.
      expect(await (await visit(path)).text()).toBe("page");
    }
    expect(await (await visit("/about/", { method: "POST" })).text()).toBe("page");
  });
});
