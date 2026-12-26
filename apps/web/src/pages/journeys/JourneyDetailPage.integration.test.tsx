import { readHeadAlternates } from "../../head-test-utils";
import { render, waitFor } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { I18nProvider, type Locale } from "../../i18n";
import JourneyDetailPage from "./JourneyDetailPage";

describe("JourneyDetailPage", () => {
  it.each<{
    locale: Locale;
    heading: string;
    itineraryHeading: string;
    inquiryLabel: string;
    title: string;
    canonical: string;
    backHref: string;
    inquireHref: string;
  }>([
    {
      locale: "en",
      heading: "Across Iberia",
      itineraryHeading: "The Itinerary",
      inquiryLabel: "Inquire About This Journey",
      title: "Across Iberia Golf Journey, Lisbon to Valencia | Albatross Society",
      canonical: "https://albatross-society.com/journeys/across-iberia",
      backHref: "/journeys",
      inquireHref: "/inquire?journey=across-iberia",
    },
    {
      locale: "zh-Hans",
      heading: "漫游伊比利亚",
      itineraryHeading: "行程安排",
      inquiryLabel: "咨询这趟旅程",
      title: "漫游伊比利亚高尔夫之旅：从里斯本到瓦伦西亚 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hans/journeys/across-iberia",
      backHref: "/zh-hans/journeys",
      inquireHref: "/zh-hans/inquire?journey=across-iberia",
    },
    {
      locale: "zh-Hant",
      heading: "漫遊伊比利",
      itineraryHeading: "行程安排",
      inquiryLabel: "諮詢這趟旅程",
      title: "漫遊伊比利高爾夫之旅：從里斯本到瓦倫西亞 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hant/journeys/across-iberia",
      backHref: "/zh-hant/journeys",
      inquireHref: "/zh-hant/inquire?journey=across-iberia",
    },
  ])(
    "renders localized journey detail, SEO metadata, and TouristTrip JSON-LD for $locale",
    async ({
      locale,
      heading,
      itineraryHeading,
      inquiryLabel,
      title,
      canonical,
      backHref,
      inquireHref,
    }) => {
      const { getAllByRole, getByRole } = render(() => (
        <I18nProvider locale={locale}>
          <JourneyDetailPage slug="across-iberia" />
        </I18nProvider>
      ));

      expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();
      const backLink = getByRole("link", { name: locale === "en" ? "All Journeys" : "全部旅程" });
      expect(backLink.getAttribute("href")).toBe(backHref);
      expect(getByRole("heading", { level: 2, name: itineraryHeading })).toBeTruthy();
      expect(getByRole("link", { name: inquiryLabel }).getAttribute("href")).toBe(inquireHref);

      await waitFor(() => {
        expect(document.title).toBe(title);

        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);

        const alternates = readHeadAlternates();
        expect(alternates).toEqual([
          { hreflang: "en", href: "https://albatross-society.com/journeys/across-iberia" },
          {
            hreflang: "zh-Hans",
            href: "https://albatross-society.com/zh-hans/journeys/across-iberia",
          },
          {
            hreflang: "zh-Hant",
            href: "https://albatross-society.com/zh-hant/journeys/across-iberia",
          },
          { hreflang: "x-default", href: "https://albatross-society.com/journeys/across-iberia" },
        ]);

        const jsonLdScript = document.head.querySelector('script[type="application/ld+json"]');
        expect(jsonLdScript?.textContent).toBeTruthy();
        const [parsed, page] = JSON.parse(jsonLdScript?.textContent ?? "[]") as {
          "@type": string;
          name?: string;
          url?: string;
          breadcrumb?: { itemListElement: unknown[] };
        }[];
        expect(page?.breadcrumb?.itemListElement).toHaveLength(3);
        expect(parsed?.["@type"]).toBe("TouristTrip");
        expect(parsed?.name).toBe(heading);
        expect(parsed?.url).toBe(canonical);
      });
    },
  );

  it("renders NotFoundPage with 404 heading and noindex for an unknown slug", async () => {
    const { getByRole } = render(() => (
      <I18nProvider locale="en">
        <JourneyDetailPage slug="unknown-tour" />
      </I18nProvider>
    ));

    expect(getByRole("heading", { level: 1, name: "404" })).toBeTruthy();

    await waitFor(() => {
      const robots = document.head.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute("content")).toBe("noindex, follow");
    });
  });
});
