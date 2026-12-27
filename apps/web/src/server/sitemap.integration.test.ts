import { describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY, type Journey } from "../content/journeys/index.ts";
import { apiEvent } from "./api-event.mock.ts";
import { serveSitemap } from "./sitemap.ts";

const request = (path = "/sitemap.xml", init: RequestInit = {}) =>
  new Request("https://albatross-society.com" + path, init);
const page = async () => new Response("page");
const answer = (journeys: readonly Partial<Journey>[]) => async () => Response.json({ journeys });
const down = async () => {
  throw new Error("down");
};
const send = (method: string) =>
  serveSitemap(apiEvent(request("/sitemap.xml", { method }), answer([])), page);

describe("sitemap.xml route", () => {
  it("returns valid localized XML sitemap for all 7 routes across 3 locales", async () => {
    const response = await serveSitemap(apiEvent(request(), answer([ACROSS_IBERIA_JOURNEY])), page);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600");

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

  it("lists only published journeys", async () => {
    const stored = answer([
      { ...ACROSS_IBERIA_JOURNEY, slug: "atlantic-coast" },
      { ...ACROSS_IBERIA_JOURNEY, slug: "secret-draft", status: "draft" },
      { ...ACROSS_IBERIA_JOURNEY, slug: "next-year", status: "coming-soon" },
    ]);
    const xml = await (await serveSitemap(apiEvent(request("/sitemap.xml/"), stored), page)).text();
    expect(xml).toContain("/zh-hans/journeys/atlantic-coast</loc>");
    expect(xml).not.toMatch(/secret-draft|next-year|across-iberia/);
  });

  it.each([
    ["is missing", undefined],
    ["throws", down],
    ["fails", async () => new Response(null, { status: 500 })],
    ["answers something else", async () => Response.json({ journeys: [{}] })],
  ])("lists the built-in journeys without caching when the API %s", async (_name, api) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await serveSitemap(apiEvent(request(), api), page);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.text()).toContain("/journeys/across-iberia</loc>");
  });

  it("answers HEAD without a body and rejects other methods", async () => {
    const head = await send("HEAD");
    expect([head.status, await head.text()]).toEqual([200, ""]);
    expect((await send("POST")).status).toBe(405);
  });
});
