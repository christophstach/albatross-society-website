import { describe, expect, it } from "vitest";
import {
  SITE_DEFAULTS,
  buildAlternateLinks,
  buildCanonicalUrl,
  buildPageTitle,
  createOrganizationJsonLd,
  createWebSiteJsonLd,
  serializeJsonLd,
} from "./seo";

describe("buildPageTitle", () => {
  it("returns site name when page title is omitted or blank", () => {
    expect(buildPageTitle()).toBe(SITE_DEFAULTS.name);
    expect(buildPageTitle("   ")).toBe(SITE_DEFAULTS.name);
  });

  it("formats page title with site name suffix", () => {
    expect(buildPageTitle("Home")).toBe(`Home | ${SITE_DEFAULTS.name}`);
    expect(buildPageTitle("  Scotland Tours  ", "Albatross Society")).toBe(
      "Scotland Tours | Albatross Society",
    );
  });

  it("avoids duplicating site name when page title matches site name", () => {
    expect(buildPageTitle("Albatross Society", "Albatross Society")).toBe("Albatross Society");
  });
});

describe("buildCanonicalUrl", () => {
  it("resolves pathnames against a valid site URL", () => {
    expect(buildCanonicalUrl("/", "https://albatross-society.org")).toBe(
      "https://albatross-society.org/",
    );
    expect(buildCanonicalUrl("/tours/scotland", "https://albatross-society.org/")).toBe(
      "https://albatross-society.org/tours/scotland",
    );
    expect(buildCanonicalUrl("tours/ireland", "https://albatross-society.org")).toBe(
      "https://albatross-society.org/tours/ireland",
    );
  });

  it("falls back to SITE_DEFAULTS.url when siteUrl is omitted", () => {
    expect(buildCanonicalUrl("/")).toBe(`${SITE_DEFAULTS.url}/`);
  });

  it("returns undefined when site URL is empty or invalid", () => {
    expect(buildCanonicalUrl("/about", "")).toBeUndefined();
    expect(buildCanonicalUrl("/about", "   ")).toBeUndefined();
    expect(buildCanonicalUrl("/about", "not-a-valid-url")).toBeUndefined();
  });
});

describe("buildAlternateLinks", () => {
  it("returns alternate links for all supported locales plus x-default for root", () => {
    expect(buildAlternateLinks("/", "https://albatross-society.org")).toEqual([
      { hreflang: "en", href: "https://albatross-society.org/" },
      { hreflang: "zh-Hans", href: "https://albatross-society.org/zh-hans" },
      { hreflang: "zh-Hant", href: "https://albatross-society.org/zh-hant" },
      { hreflang: "x-default", href: "https://albatross-society.org/" },
    ]);
  });

  it("normalizes unprefixed and prefixed nested paths consistently", () => {
    const expected = [
      { hreflang: "en", href: "https://albatross-society.org/tours/scotland" },
      { hreflang: "zh-Hans", href: "https://albatross-society.org/zh-hans/tours/scotland" },
      { hreflang: "zh-Hant", href: "https://albatross-society.org/zh-hant/tours/scotland" },
      { hreflang: "x-default", href: "https://albatross-society.org/tours/scotland" },
    ];

    expect(buildAlternateLinks("/tours/scotland", "https://albatross-society.org")).toEqual(
      expected,
    );
    expect(
      buildAlternateLinks("/zh-hans/tours/scotland", "https://albatross-society.org/"),
    ).toEqual(expected);
  });

  it("returns an empty list when siteUrl is empty or invalid", () => {
    expect(buildAlternateLinks("/", "")).toEqual([]);
    expect(buildAlternateLinks("/", "not-a-valid-url")).toEqual([]);
  });
});

describe("JSON-LD helpers", () => {
  it("builds typed Organization JSON-LD with defaults and overrides", () => {
    expect(
      createOrganizationJsonLd({
        type: "TravelAgency",
        name: "Albatross Society",
        url: "https://albatross-society.org",
        sameAs: ["https://instagram.com/albatrosssociety", ""],
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "TravelAgency",
      name: "Albatross Society",
      url: "https://albatross-society.org",
      sameAs: ["https://instagram.com/albatrosssociety"],
    });
  });

  it("builds typed WebSite JSON-LD with supported inLanguage locales", () => {
    expect(
      createWebSiteJsonLd({
        name: "Albatross Society",
        url: "https://albatross-society.org",
        inLanguage: "en",
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Albatross Society",
      url: "https://albatross-society.org",
      inLanguage: "en",
    });

    expect(
      createWebSiteJsonLd({
        name: "Albatross Society",
        url: "https://albatross-society.org/zh-hans",
        inLanguage: "zh-Hans",
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Albatross Society",
      url: "https://albatross-society.org/zh-hans",
      inLanguage: "zh-Hans",
    });

    expect(
      createWebSiteJsonLd({
        name: "Albatross Society",
        url: "https://albatross-society.org/zh-hant",
        inLanguage: "zh-Hant",
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Albatross Society",
      url: "https://albatross-society.org/zh-hant",
      inLanguage: "zh-Hant",
    });
  });

  it("escapes < characters to prevent closing script tag injection", () => {
    const payload = createOrganizationJsonLd({
      name: "</script><script>alert(1)</script>",
    });
    const serialized = serializeJsonLd(payload);

    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>\\u003cscript>alert(1)\\u003c/script>");
    expect(JSON.parse(serialized)).toEqual(payload);
  });
});
