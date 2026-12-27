import type { StartMiddleware } from "@solidjs/vite-plugin";
import { getPublishedJourneys } from "../content/journeys/index.ts";
import { SUPPORTED_LOCALES, localizePath } from "../i18n";
import { buildAlternateLinks, buildCanonicalUrl } from "../lib/seo";
import { loadPublicJourneys } from "./api.ts";
import { extractRuntimeEnv, getSiteUrl } from "./env.ts";

const STATIC_ROUTES: readonly string[] = [
  "/",
  "/journeys",
  "/experiences",
  "/about",
  "/inquire",
  "/privacy",
];

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function buildSitemap(slugs: readonly string[], baseUrl: string): string {
  const allRoutes = [...STATIC_ROUTES, ...slugs.map((slug) => `/journeys/${slug}`)];
  const urlEntries = allRoutes
    .flatMap((routePath) => {
      const alternates = buildAlternateLinks(routePath, baseUrl);
      const alternateTags = alternates
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(alt.href)}" />`,
        )
        .join("\n");

      return SUPPORTED_LOCALES.map((locale) => {
        const loc = buildCanonicalUrl(localizePath(routePath, locale), baseUrl);
        if (!loc) return "";
        return [
          "  <url>",
          `    <loc>${escapeXml(loc)}</loc>`,
          ...(alternateTags ? [alternateTags] : []),
          "  </url>",
        ].join("\n");
      });
    })
    .filter((entry) => entry.length > 0)
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...(urlEntries ? [urlEntries] : []),
    "</urlset>",
    "",
  ].join("\n");
}

/** Lists the published journeys. Without the API these are the built-in ones, and not cached. */
export const serveSitemap: StartMiddleware = async (event, next) => {
  const { request } = event;
  if (new URL(request.url).pathname.replace(/\/+$/, "") !== "/sitemap.xml") return next();
  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const stored = await loadPublicJourneys(event);
  const published = stored?.filter(({ status }) => status === "published");
  const slugs = (published ?? getPublishedJourneys()).map(({ slug }) => slug);
  const body = buildSitemap(slugs, getSiteUrl(extractRuntimeEnv(event)));
  return new Response(request.method === "HEAD" ? null : body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": stored ? "public, max-age=3600" : "no-store",
    },
  });
};
