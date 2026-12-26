import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function parseRules(source: string): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  let headers: Map<string, string> | undefined;
  for (const line of source.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (/^\s/.test(line)) {
      const separator = line.indexOf(":");
      const name = line.slice(0, separator).trim();
      if (!headers || separator < 1 || headers.has(name)) throw new Error(`Invalid line: ${line}`);
      headers.set(name, line.slice(separator + 1).trim());
    } else {
      if (rules.has(line)) throw new Error(`Duplicate rule: ${line}`);
      headers = new Map();
      rules.set(line, headers);
    }
  }
  return rules;
}

const rules = parseRules(readFileSync("public/_headers", "utf8"));

function valuesOf(name: string): Record<string, string> {
  return Object.fromEntries(
    [...rules].flatMap(([pattern, headers]) => {
      const value = headers.get(name);
      return value === undefined ? [] : [[pattern, value]];
    }),
  );
}

describe("static file headers", () => {
  // Cloudflare joins the values of all matching rules, so the policy may only appear once.
  it("sets one script-free content policy for every static file", () => {
    expect(valuesOf("Content-Security-Policy")).toEqual({
      "/*": [
        "default-src 'self'",
        "script-src 'none'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "object-src 'none'",
        "base-uri 'none'",
        "frame-ancestors 'self'",
        "form-action 'none'",
      ].join("; "),
    });
  });

  it("blocks indexing on staging and workers.dev hostnames only", () => {
    expect(valuesOf("X-Robots-Tag")).toEqual({
      "https://staging.albatross-society.com/*": "noindex, nofollow",
      "https://:worker.:account.workers.dev/*": "noindex, nofollow",
    });
  });

  it("keeps the caching rules", () => {
    const day = "public, max-age=86400";
    expect(valuesOf("Cache-Control")).toEqual({
      "/assets/*": "public, max-age=31536000, immutable",
      "/images/*": `${day}, stale-while-revalidate=604800`,
      "/favicon.ico": day,
      "/favicon.svg": day,
      "/apple-touch-icon.png": day,
      "/icon-180.png": day,
      "/icon-512.png": day,
      "/manifest.webmanifest": "public, max-age=3600",
    });
  });
});
