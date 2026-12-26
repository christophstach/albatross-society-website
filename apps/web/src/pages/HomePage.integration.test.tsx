import { readHeadAlternates } from "../head-test-utils";
import { render, waitFor } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider, type Locale } from "../i18n";
import HomePage from "./HomePage";

function readOgAlternateLocales(): string[] {
  return Array.from(document.head.querySelectorAll('meta[property="og:locale:alternate"]'))
    .map((meta) => meta.getAttribute("content"))
    .filter((value): value is string => value !== null);
}

describe("HomePage", () => {
  it("excludes the staging home page from indexing and alternate language links", async () => {
    vi.stubEnv("VITE_DEPLOY_STAGE", "staging");
    try {
      render(() => (
        <I18nProvider locale="en">
          <HomePage />
        </I18nProvider>
      ));
      await waitFor(() => {
        expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe(
          "noindex, nofollow",
        );
        expect(readHeadAlternates()).toEqual([]);
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it.each<{
    locale: Locale;
    heading: string;
    title: string;
    canonical: string;
    ogLocale: string;
    ogAlternates: string[];
    journeysHref: string;
    inquireHref: string;
    experiencesHref: string;
  }>([
    {
      locale: "en",
      heading: "Private Golf & Cultural Journeys",
      title: "Private Golf & Cultural Journeys | Albatross Society",
      canonical: "https://albatross-society.com/",
      ogLocale: "en_US",
      ogAlternates: ["zh_CN", "zh_TW"],
      journeysHref: "/journeys",
      inquireHref: "/inquire",
      experiencesHref: "/experiences",
    },
    {
      locale: "zh-Hans",
      heading: "私人高尔夫与人文之旅。",
      title: "私人高尔夫与人文之旅 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hans",
      ogLocale: "zh_CN",
      ogAlternates: ["en_US", "zh_TW"],
      journeysHref: "/zh-hans/journeys",
      inquireHref: "/zh-hans/inquire",
      experiencesHref: "/zh-hans/experiences",
    },
    {
      locale: "zh-Hant",
      heading: "私人高爾夫與人文之旅。",
      title: "私人高爾夫與人文之旅 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hant",
      ogLocale: "zh_TW",
      ogAlternates: ["en_US", "zh_CN"],
      journeysHref: "/zh-hant/journeys",
      inquireHref: "/zh-hant/inquire",
      experiencesHref: "/zh-hant/experiences",
    },
  ])(
    "renders localized editorial sections, SEO metadata, and JSON-LD for $locale",
    async ({
      locale,
      heading,
      title,
      canonical,
      ogLocale,
      ogAlternates,
      journeysHref,
      inquireHref,
      experiencesHref,
    }) => {
      const { getAllByRole, getByRole, container } = render(() => (
        <I18nProvider locale={locale}>
          <HomePage />
        </I18nProvider>
      ));

      const h1s = getAllByRole("heading", { level: 1 });
      expect(h1s).toHaveLength(1);
      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();

      expect(container.querySelector("h3.journey-card__title")).toBeTruthy();
      expect(container.querySelector(".journey-card__image")?.getAttribute("loading")).toBe("lazy");
      expect(container.querySelector(`a[href="${journeysHref}"]`)).toBeTruthy();
      expect(container.querySelector(`a[href="${journeysHref}/across-iberia"]`)).toBeTruthy();
      expect(container.querySelector(`a[href="${inquireHref}"]`)).toBeTruthy();
      expect(container.querySelector(`a[href="${experiencesHref}"]`)).toBeTruthy();

      await waitFor(() => {
        expect(document.title).toBe(title);

        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);

        const alternates = readHeadAlternates();
        expect(alternates).toHaveLength(4);
        expect(alternates).toEqual([
          { hreflang: "en", href: "https://albatross-society.com/" },
          { hreflang: "zh-Hans", href: "https://albatross-society.com/zh-hans" },
          { hreflang: "zh-Hant", href: "https://albatross-society.com/zh-hant" },
          { hreflang: "x-default", href: "https://albatross-society.com/" },
        ]);

        const ogLocaleEl = document.head.querySelector('meta[property="og:locale"]');
        expect(ogLocaleEl?.getAttribute("content")).toBe(ogLocale);

        expect(readOgAlternateLocales()).toEqual(ogAlternates);

        const jsonLdScript = document.head.querySelector('script[type="application/ld+json"]');
        expect(jsonLdScript?.textContent).toBeTruthy();
        const parsed = JSON.parse(jsonLdScript?.textContent ?? "[]") as Array<{ "@type": string }>;
        expect(parsed.map((entry) => entry["@type"])).toEqual([
          "TravelAgency",
          "WebSite",
          "TouristTrip",
          "WebPage",
        ]);
      });
    },
  );
});
