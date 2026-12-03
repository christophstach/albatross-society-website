import type { APIEvent, APIHandler } from "filesystem-routing/api";
import { createDb } from "../db/client.ts";
import { SUPPORTED_LOCALES, localizePath } from "../i18n";
import { buildAlternateLinks, buildCanonicalUrl } from "../lib/seo";
import { extractD1Binding, getSiteUrl, type RuntimeEnvInput } from "../server/env";
import { listPublishedJourneySlugsFromDb } from "../server/journeys.ts";

const STATIC_ROUTES: readonly string[] = ["/", "/journeys", "/experiences", "/about", "/inquire"];

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function isRecord(value: unknown): value is RuntimeEnvInput {
  return typeof value === "object" && value !== null;
}

function extractRuntimeEnv(event: APIEvent): RuntimeEnvInput | undefined {
  if (isRecord(event.env)) {
    return event.env;
  }

  const context = event.context;
  if (isRecord(context) && isRecord(context.cloudflare) && isRecord(context.cloudflare.env)) {
    return context.cloudflare.env;
  }

  return undefined;
}

export const GET: APIHandler = async (event) => {
  const runtimeEnv = extractRuntimeEnv(event);
  const baseUrl = getSiteUrl(runtimeEnv);
  const d1 = extractD1Binding(runtimeEnv);
  const db = d1 ? createDb(d1) : undefined;
  const publishedSlugs = await listPublishedJourneySlugsFromDb(db);
  const allRoutes = [...STATIC_ROUTES, ...publishedSlugs.map((slug) => `/journeys/${slug}`)];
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

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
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
