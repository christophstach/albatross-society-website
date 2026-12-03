import { cleanup, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { I18nProvider, type Locale } from "../i18n";
import NotFoundPage from "./[...404]";
import HomePage from "./index";
import { GET as getSitemap } from "./sitemap.xml";
import ZhHansHomePage from "./zh-hans/index";
import ZhHantHomePage from "./zh-hant/index";

afterEach(() => {
  cleanup();
  flush();
  document.documentElement.lang = "";
  document.documentElement.dir = "";
});

function readHeadAlternates(): Array<{ hreflang: string | null; href: string | null }> {
  return Array.from(document.head.querySelectorAll('link[rel="alternate"][hreflang]')).map(
    (link) => ({
      hreflang: link.getAttribute("hreflang"),
      href: link.getAttribute("href"),
    }),
  );
}

function readOgAlternateLocales(): string[] {
  return Array.from(document.head.querySelectorAll('meta[property="og:locale:alternate"]'))
    .map((meta) => meta.getAttribute("content"))
    .filter((value): value is string => value !== null);
}

describe("HomePage", () => {
  it.each<{
    locale: Locale;
    heading: string;
    title: string;
    canonical: string;
    ogLocale: string;
    ogAlternates: string[];
  }>([
    {
      locale: "en",
      heading: "Hallo World",
      title: "Home | Albatross Society",
      canonical: "https://albatross-society.org/",
      ogLocale: "en_US",
      ogAlternates: ["zh_CN", "zh_TW"],
    },
    {
      locale: "zh-Hans",
      heading: "你好，世界",
      title: "首页 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hans",
      ogLocale: "zh_CN",
      ogAlternates: ["en_US", "zh_TW"],
    },
    {
      locale: "zh-Hant",
      heading: "你好，世界",
      title: "首頁 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hant",
      ogLocale: "zh_TW",
      ogAlternates: ["en_US", "zh_CN"],
    },
  ])(
    "renders localized heading, title, canonical, hreflang alternates, and og:locale for $locale",
    async ({ locale, heading, title, canonical, ogLocale, ogAlternates }) => {
      const { getByRole } = render(() => (
        <I18nProvider locale={locale}>
          <HomePage />
        </I18nProvider>
      ));

      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();

      await waitFor(() => {
        expect(document.title).toBe(title);

        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);

        const alternates = readHeadAlternates();
        expect(alternates).toHaveLength(4);
        expect(alternates).toEqual([
          { hreflang: "en", href: "https://albatross-society.org/" },
          { hreflang: "zh-Hans", href: "https://albatross-society.org/zh-hans" },
          { hreflang: "zh-Hant", href: "https://albatross-society.org/zh-hant" },
          { hreflang: "x-default", href: "https://albatross-society.org/" },
        ]);

        const ogLocaleEl = document.head.querySelector('meta[property="og:locale"]');
        expect(ogLocaleEl?.getAttribute("content")).toBe(ogLocale);

        expect(readOgAlternateLocales()).toEqual(ogAlternates);
      });
    },
  );

  it("re-exports HomePage from localized route entry files", () => {
    expect(ZhHansHomePage).toBe(HomePage);
    expect(ZhHantHomePage).toBe(HomePage);
  });
});

describe("NotFoundPage", () => {
  it.each<{ locale: Locale; title: string; ogLocale: string }>([
    { locale: "en", title: "Page Not Found | Albatross Society", ogLocale: "en_US" },
    { locale: "zh-Hant", title: "找不到頁面 | Albatross Society", ogLocale: "zh_TW" },
  ])(
    "renders a 404 heading and localized noindex metadata for $locale",
    async ({ locale, title, ogLocale }) => {
      const { getByRole } = render(() => (
        <I18nProvider locale={locale}>
          <NotFoundPage />
        </I18nProvider>
      ));

      expect(getByRole("heading", { level: 1, name: "404" })).toBeTruthy();

      await waitFor(() => {
        expect(document.title).toBe(title);

        const robots = document.head.querySelector('meta[name="robots"]');
        expect(robots?.getAttribute("content")).toBe("noindex, follow");

        const ogLocaleEl = document.head.querySelector('meta[property="og:locale"]');
        expect(ogLocaleEl?.getAttribute("content")).toBe(ogLocale);

        expect(readHeadAlternates()).toHaveLength(0);
      });
    },
  );
});

describe("sitemap.xml route", () => {
  it("returns valid localized XML sitemap with xhtml:link hreflang alternates", async () => {
    const result = await getSitemap({
      request: new Request("https://albatross-society.org/sitemap.xml"),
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
    expect(xml).toContain("<loc>https://albatross-society.org/</loc>");
    expect(xml).toContain("<loc>https://albatross-society.org/zh-hans</loc>");
    expect(xml).toContain("<loc>https://albatross-society.org/zh-hant</loc>");
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="en" href="https://albatross-society.org/" />',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="zh-Hans" href="https://albatross-society.org/zh-hans" />',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="zh-Hant" href="https://albatross-society.org/zh-hant" />',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://albatross-society.org/" />',
    );
  });
});
