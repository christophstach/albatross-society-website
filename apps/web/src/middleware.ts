import type { StartMiddleware } from "@solidjs/vite-plugin";
import { stripLocalePrefix } from "./i18n/config";
import { protectAdminPages } from "./server/admin-pages.ts";
import { forwardApiRequests, loadPublicJourneys } from "./server/api.ts";
import { extractRuntimeEnv, getSiteUrl, isNonProductionRequest } from "./server/env.ts";
import { servePreview } from "./server/preview.ts";
import { serveSitemap } from "./server/sitemap.ts";

const BASE_SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["X-Frame-Options", "SAMEORIGIN"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
];

function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary);
}

function buildContentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
}

const securityAndRobotsMiddleware: StartMiddleware = async (event, next) => {
  const runtimeEnv = extractRuntimeEnv(event);
  const nonProduction = isNonProductionRequest(event.request, runtimeEnv);
  const url = new URL(event.request.url);

  if (
    url.pathname === "/robots.txt" &&
    (event.request.method === "GET" || event.request.method === "HEAD")
  ) {
    const body = nonProduction
      ? "User-agent: *\nDisallow: /\n"
      : `User-agent: *\nAllow: /\n\nSitemap: ${getSiteUrl(runtimeEnv)}/sitemap.xml\n`;
    const headers = new Headers({
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": nonProduction ? "no-store" : "public, max-age=3600",
    });
    for (const [name, value] of BASE_SECURITY_HEADERS) {
      headers.set(name, value);
    }
    if (nonProduction) {
      headers.set("X-Robots-Tag", "noindex, nofollow");
    }
    return new Response(event.request.method === "HEAD" ? null : body, { status: 200, headers });
  }

  const nonce = createNonce();
  event.nonce = { script: nonce, style: false };
  event.locals.cspNonce = nonce;

  if (nonProduction) {
    event.response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  for (const [name, value] of BASE_SECURITY_HEADERS) {
    if (!event.response.headers.has(name)) {
      event.response.headers.set(name, value);
    }
  }
  if (!event.response.headers.has("Content-Security-Policy")) {
    event.response.headers.set("Content-Security-Policy", buildContentSecurityPolicy(nonce));
  }

  const response = await next();
  if (nonProduction && !response.headers.has("X-Robots-Tag")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  for (const [name, value] of BASE_SECURITY_HEADERS) {
    if (!response.headers.has(name)) {
      response.headers.set(name, value);
    }
  }
  const contentType = response.headers.get("Content-Type") ?? "";
  if (contentType.includes("text/html") && !response.headers.has("Content-Security-Policy")) {
    response.headers.set("Content-Security-Policy", buildContentSecurityPolicy(nonce));
  }
  return response;
};

/** The router renders nothing at an address with a trailing slash, so each page has only one. */
const removeTrailingSlash: StartMiddleware = (event, next) => {
  const { pathname, search } = new URL(event.request.url);
  const isPageRequest = ["GET", "HEAD"].includes(event.request.method);
  if (!isPageRequest || !/.\/$/.test(pathname) || pathname.startsWith("/api/")) return next();
  // A single leading slash keeps the visitor on this site, because `//` would name another one.
  const path = "/" + pathname.replaceAll(/^\/+|\/+$/g, "");
  return new Response(null, { status: 308, headers: { Location: path + search } });
};

const loadJourneys: StartMiddleware = async (event, next) => {
  const path = stripLocalePrefix(new URL(event.request.url).pathname);
  if (path === "/" || path === "/journeys" || path.startsWith("/journeys/")) {
    const journeys = await loadPublicJourneys(event);
    if (journeys) event.locals.publicJourneys = journeys;
  }
  return next();
};

export default [
  securityAndRobotsMiddleware,
  removeTrailingSlash,
  protectAdminPages,
  servePreview,
  loadJourneys,
  serveSitemap,
  forwardApiRequests,
] satisfies StartMiddleware[];
