import type { APIEvent, APIHandler } from "filesystem-routing/api";
import { buildCanonicalUrl } from "../lib/seo";
import { getSiteUrl, type RuntimeEnvInput } from "../server/env";

const STATIC_ROUTES: readonly string[] = ["/"];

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

export const GET: APIHandler = (event) => {
  const baseUrl = getSiteUrl(extractRuntimeEnv(event));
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
