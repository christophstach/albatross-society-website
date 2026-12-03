import type { APIHandler } from "filesystem-routing/api";
import { SITE_DEFAULTS, buildCanonicalUrl } from "../lib/seo";

const STATIC_ROUTES: readonly string[] = ["/"];

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function resolveBaseUrl(requestUrl: string): string {
  if (SITE_DEFAULTS.url) {
    return SITE_DEFAULTS.url;
  }

  try {
    return new URL(requestUrl).origin;
  } catch {
    return "";
  }
}

export const GET: APIHandler = (event) => {
  const baseUrl = resolveBaseUrl(event.request.url);
  const urlEntries = STATIC_ROUTES.map((routePath) => {
    const loc = buildCanonicalUrl(routePath, baseUrl);
    if (!loc) return "";
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n  </url>`;
  })
    .filter((entry) => entry.length > 0)
    .join("\n");

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...(urlEntries ? [urlEntries] : []),
    "</urlset>",
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
