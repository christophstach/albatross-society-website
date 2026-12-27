import { describe, expect, it } from "vitest";
import { GET as getSitemap } from "./sitemap.ts";

describe("sitemap.xml route", () => {
  it("returns valid localized XML sitemap for all 7 routes across 3 locales", async () => {
    const result = await getSitemap({
      request: new Request("https://albatross-society.com/sitemap.xml"),
    });

    expect(result).toBeInstanceOf(Response);
    const response = result as Response;
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");

    const xml = await response.text();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    );

    const urlMatches = xml.match(/<url>/g);
    expect(urlMatches).toHaveLength(21);

    for (const route of [
      "",
      "/journeys",
      "/journeys/across-iberia",
      "/experiences",
      "/about",
      "/inquire",
      "/privacy",
    ]) {
      const enLoc = route
        ? `https://albatross-society.com${route}`
        : "https://albatross-society.com/";
      const zhHansLoc = `https://albatross-society.com/zh-hans${route}`;
      const zhHantLoc = `https://albatross-society.com/zh-hant${route}`;

      expect(xml).toContain(`<loc>${enLoc}</loc>`);
      expect(xml).toContain(`<loc>${zhHansLoc}</loc>`);
      expect(xml).toContain(`<loc>${zhHantLoc}</loc>`);
      expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="en" href="${enLoc}" />`);
      expect(xml).toContain(
        `<xhtml:link rel="alternate" hreflang="zh-Hans" href="${zhHansLoc}" />`,
      );
      expect(xml).toContain(
        `<xhtml:link rel="alternate" hreflang="zh-Hant" href="${zhHantLoc}" />`,
      );
      expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="x-default" href="${enLoc}" />`);
    }
  });
});
