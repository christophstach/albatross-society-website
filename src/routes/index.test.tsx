import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush, type Component } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FaqAccordion } from "../components/FaqAccordion";
import { IberiaRouteMap } from "../components/IberiaRouteMap";
import { InquiryForm } from "../components/InquiryForm";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys";
import { I18nProvider, type Locale } from "../i18n";
import {
  resetJourneysCacheForTests,
  useJourneys,
  usePublishedJourneys,
} from "../lib/journeysStore";
import NotFoundPage from "./[...404]";
import AboutPage from "./about";
import AdminLoginPage from "./admin/login";
import ExperiencesPage from "./experiences";
import HomePage from "./index";
import InquirePage from "./inquire";
import JourneyDetailPage from "./journeys/[slug]";
import JourneysPage from "./journeys/index";
import PrivacyPage from "./privacy";
import { GET as getSitemap } from "./sitemap.xml";
import ZhHansAboutPage from "./zh-hans/about";
import ZhHansExperiencesPage from "./zh-hans/experiences";
import ZhHansHomePage from "./zh-hans/index";
import ZhHansInquirePage from "./zh-hans/inquire";
import ZhHansJourneyDetailPage from "./zh-hans/journeys/[slug]";
import ZhHansJourneysPage from "./zh-hans/journeys/index";
import ZhHansPrivacyPage from "./zh-hans/privacy";
import ZhHantAboutPage from "./zh-hant/about";
import ZhHantExperiencesPage from "./zh-hant/experiences";
import ZhHantHomePage from "./zh-hant/index";
import ZhHantInquirePage from "./zh-hant/inquire";
import ZhHantJourneyDetailPage from "./zh-hant/journeys/[slug]";
import ZhHantJourneysPage from "./zh-hant/journeys/index";
import ZhHantPrivacyPage from "./zh-hant/privacy";

afterEach(() => {
  cleanup();
  flush();
  resetJourneysCacheForTests();
  vi.restoreAllMocks();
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
    journeysHref: string;
    inquireHref: string;
    experiencesHref: string;
  }>([
    {
      locale: "en",
      heading: "Journeys shaped by rhythm, atmosphere, and place.",
      title: "Home | Albatross Society",
      canonical: "https://albatross-society.org/",
      ogLocale: "en_US",
      ogAlternates: ["zh_CN", "zh_TW"],
      journeysHref: "/journeys",
      inquireHref: "/inquire",
      experiencesHref: "/experiences",
    },
    {
      locale: "zh-Hans",
      heading: "把时间留给球场、风景，和一场不赶路的旅行。",
      title: "首页 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hans",
      ogLocale: "zh_CN",
      ogAlternates: ["en_US", "zh_TW"],
      journeysHref: "/zh-hans/journeys",
      inquireHref: "/zh-hans/inquire",
      experiencesHref: "/zh-hans/experiences",
    },
    {
      locale: "zh-Hant",
      heading: "把時間留給球場、風景，和一場不趕路的旅行。",
      title: "首頁 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hant",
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
          { hreflang: "en", href: "https://albatross-society.org/" },
          { hreflang: "zh-Hans", href: "https://albatross-society.org/zh-hans" },
          { hreflang: "zh-Hant", href: "https://albatross-society.org/zh-hant" },
          { hreflang: "x-default", href: "https://albatross-society.org/" },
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
        ]);
      });
    },
  );
});

describe("IberiaRouteMap", () => {
  it("switches active stop on tab click and keyboard navigation", () => {
    const { getByRole } = render(() => (
      <I18nProvider locale="en">
        <IberiaRouteMap />
      </I18nProvider>
    ));

    const lisbonTab = getByRole("tab", { name: /Lisbon & Sintra/i });
    const algarveTab = getByRole("tab", { name: /Comporta & the Algarve/i });
    const valenciaTab = getByRole("tab", { name: /Valencia & Las Fallas/i });

    expect(lisbonTab.getAttribute("aria-selected")).toBe("true");
    expect(getByRole("tabpanel").textContent).toContain("Lisbon & Sintra");

    fireEvent.click(valenciaTab);
    flush();

    expect(valenciaTab.getAttribute("aria-selected")).toBe("true");
    expect(lisbonTab.getAttribute("aria-selected")).toBe("false");
    expect(getByRole("tabpanel").textContent).toContain("Valencia & Las Fallas");

    fireEvent.keyDown(valenciaTab, { key: "Home" });
    flush();
    expect(lisbonTab.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(lisbonTab, { key: "ArrowRight" });
    flush();
    expect(algarveTab.getAttribute("aria-selected")).toBe("true");
    expect(getByRole("tabpanel").textContent).toContain("Comporta & the Algarve");
  });
});

describe("InquiryForm", () => {
  it("validates required fields, submits valid inquiries via POST /api/inquiries, and resets cleanly", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/api/inquiries")) {
        return Response.json({ ok: true, id: "inq-test-1" }, { status: 201 });
      }
      return Response.json({ journeys: [] }, { status: 200 });
    });

    const { getByRole, getByLabelText, getAllByRole, queryAllByRole } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="test-inquiry" />
      </I18nProvider>
    ));

    const submitButton = getByRole("button", { name: "Send Private Inquiry" });
    fireEvent.click(submitButton);
    flush();

    const alerts = getAllByRole("alert");
    expect(alerts).toHaveLength(2);

    const nameInput = getByLabelText("Your Name") as HTMLInputElement;
    const emailInput = getByLabelText("Email Address") as HTMLInputElement;
    expect(nameInput.getAttribute("aria-invalid")).toBe("true");
    expect(emailInput.getAttribute("aria-invalid")).toBe("true");

    fireEvent.input(nameInput, { target: { value: "Claire Lin" } });
    fireEvent.input(emailInput, { target: { value: "claire@example.com" } });
    flush();

    expect(queryAllByRole("alert")).toHaveLength(0);

    fireEvent.click(submitButton);
    flush();

    await waitFor(() => {
      expect(
        getByRole("heading", { level: 3, name: "Thank you—your inquiry has been received." }),
      ).toBeTruthy();
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === "/api/inquiries" && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
    expect(JSON.parse(String(postCall?.[1]?.body))).toMatchObject({
      name: "Claire Lin",
      email: "claire@example.com",
      journeySlug: "across-iberia",
      groupSize: "couple",
      preferredSeason: "spring",
      locale: "en",
    });

    fireEvent.click(getByRole("button", { name: "Submit Another Inquiry" }));
    flush();

    expect((getByLabelText("Your Name") as HTMLInputElement).value).toBe("");
    expect((getByLabelText("Email Address") as HTMLInputElement).value).toBe("");
  });

  it("renders published journeys plus bespoke option and honors initialJourney preselection", () => {
    const { getByLabelText } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="bespoke-inquiry" initialJourney="bespoke" />
      </I18nProvider>
    ));

    const journeySelect = getByLabelText("Journey of Interest") as HTMLSelectElement;
    expect(journeySelect.value).toBe("bespoke");
    expect(Array.from(journeySelect.options).map((option) => option.value)).toEqual([
      "across-iberia",
      "bespoke",
    ]);

    cleanup();
    flush();

    const { getByLabelText: getByLabelTextSlug } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="slug-inquiry" initialJourney="across-iberia" />
      </I18nProvider>
    ));

    const slugSelect = getByLabelTextSlug("Journey of Interest") as HTMLSelectElement;
    expect(slugSelect.value).toBe("across-iberia");
  });

  it("preserves the selected journey emphasis in the submitted message", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/api/inquiries")) {
        return Response.json({ ok: true, id: "inq-emphasis-1" }, { status: 201 });
      }
      return Response.json({ journeys: [] }, { status: 200 });
    });

    const { getByRole, getByLabelText } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="emphasis-inquiry" />
      </I18nProvider>
    ));

    fireEvent.input(getByLabelText("Your Name"), { target: { value: "Daniel Tan" } });
    fireEvent.input(getByLabelText("Email Address"), { target: { value: "daniel@example.com" } });
    fireEvent.change(getByLabelText("Journey Emphasis"), {
      target: { value: "parallel-program" },
    });
    fireEvent.input(getByLabelText("Notes & Aspirations"), {
      target: { value: "Traveling with my non-golfing spouse." },
    });
    flush();

    fireEvent.click(getByRole("button", { name: "Send Private Inquiry" }));
    flush();

    await waitFor(() => {
      expect(
        getByRole("heading", { level: 3, name: "Thank you—your inquiry has been received." }),
      ).toBeTruthy();
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === "/api/inquiries" && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
    expect(JSON.parse(String(postCall?.[1]?.body))).toMatchObject({
      name: "Daniel Tan",
      email: "daniel@example.com",
      message:
        "[Emphasis: Golf + Dedicated Companion Program]\n\nTraveling with my non-golfing spouse.",
    });
  });
});

describe("FaqAccordion", () => {
  it("expands and collapses items while updating aria-expanded", () => {
    const { getAllByRole } = render(() => (
      <I18nProvider locale="en">
        <FaqAccordion idPrefix="test-faq" />
      </I18nProvider>
    ));

    const triggers = getAllByRole("button");
    expect(triggers).toHaveLength(5);
    expect(triggers[0]?.getAttribute("aria-expanded")).toBe("true");
    expect(triggers[1]?.getAttribute("aria-expanded")).toBe("false");

    const firstPanelId = triggers[0]?.getAttribute("aria-controls") ?? "";
    const secondPanelId = triggers[1]?.getAttribute("aria-controls") ?? "";
    expect(document.getElementById(firstPanelId)?.hasAttribute("hidden")).toBe(false);
    expect(document.getElementById(secondPanelId)?.hasAttribute("hidden")).toBe(true);

    fireEvent.click(triggers[1]!);
    flush();

    expect(triggers[0]?.getAttribute("aria-expanded")).toBe("false");
    expect(triggers[1]?.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(firstPanelId)?.hasAttribute("hidden")).toBe(true);
    expect(document.getElementById(secondPanelId)?.hasAttribute("hidden")).toBe(false);

    fireEvent.click(triggers[1]!);
    flush();

    expect(triggers[1]?.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(secondPanelId)?.hasAttribute("hidden")).toBe(true);
  });
});

describe("Dedicated subpages and localized re-exports", () => {
  it.each<{
    name: string;
    Component: Component;
    heading: string;
    title: string;
    canonical: string;
  }>([
    {
      name: "JourneysPage",
      Component: JourneysPage,
      heading: "Curated Golf Journeys",
      title: "Iberian Journeys | Albatross Society",
      canonical: "https://albatross-society.org/journeys",
    },
    {
      name: "ExperiencesPage",
      Component: ExperiencesPage,
      heading: "Experiences",
      title: "Experiences | Albatross Society",
      canonical: "https://albatross-society.org/experiences",
    },
    {
      name: "AboutPage",
      Component: AboutPage,
      heading: "About Albatross Society",
      title: "About the Society | Albatross Society",
      canonical: "https://albatross-society.org/about",
    },
    {
      name: "InquirePage",
      Component: InquirePage,
      heading: "Private Inquiry",
      title: "Private Inquiry | Albatross Society",
      canonical: "https://albatross-society.org/inquire",
    },
  ])(
    "renders $name with single h1 and unique SEO metadata",
    async ({ Component, heading, title, canonical }) => {
      const { getAllByRole, getByRole } = render(() => (
        <I18nProvider locale="en">
          <Component />
        </I18nProvider>
      ));

      expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();

      await waitFor(() => {
        expect(document.title).toBe(title);
        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);
      });
    },
  );

  it("renders JourneysPage catalog with single-tour modifier, card links, and bespoke section", () => {
    const { container } = render(() => (
      <I18nProvider locale="en">
        <JourneysPage />
      </I18nProvider>
    ));

    expect(container.querySelector(".journey-catalog.journey-catalog--single")).toBeTruthy();
    expect(container.querySelector('a[href="/journeys/across-iberia"]')).toBeTruthy();
    expect(container.querySelector('a[href="/inquire?journey=across-iberia"]')).toBeTruthy();
    expect(container.querySelector('a[href="/inquire?journey=bespoke"]')).toBeTruthy();
  });

  it("re-exports all pages from zh-hans and zh-hant route entry files", () => {
    expect(ZhHansHomePage).toBe(HomePage);
    expect(ZhHantHomePage).toBe(HomePage);
    expect(ZhHansJourneysPage).toBe(JourneysPage);
    expect(ZhHantJourneysPage).toBe(JourneysPage);
    expect(ZhHansJourneyDetailPage).toBe(JourneyDetailPage);
    expect(ZhHantJourneyDetailPage).toBe(JourneyDetailPage);
    expect(ZhHansExperiencesPage).toBe(ExperiencesPage);
    expect(ZhHantExperiencesPage).toBe(ExperiencesPage);
    expect(ZhHansAboutPage).toBe(AboutPage);
    expect(ZhHantAboutPage).toBe(AboutPage);
    expect(ZhHansInquirePage).toBe(InquirePage);
    expect(ZhHantInquirePage).toBe(InquirePage);
    expect(ZhHansPrivacyPage).toBe(PrivacyPage);
    expect(ZhHantPrivacyPage).toBe(PrivacyPage);
  });
});

describe("PrivacyPage", () => {
  it.each<{
    locale: Locale;
    heading: string;
    title: string;
    canonical: string;
  }>([
    {
      locale: "en",
      heading: "Privacy & Confidentiality",
      title: "Privacy & Confidentiality | Albatross Society",
      canonical: "https://albatross-society.org/privacy",
    },
    {
      locale: "zh-Hans",
      heading: "隐私与保密承诺",
      title: "隐私与保密承诺 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hans/privacy",
    },
    {
      locale: "zh-Hant",
      heading: "隱私與保密承諾",
      title: "隱私與保密承諾 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hant/privacy",
    },
  ])(
    "renders localized heading, all five policy sections, and SEO metadata for $locale",
    async ({ locale, heading, title, canonical }) => {
      const { getAllByRole, getByRole } = render(() => (
        <I18nProvider locale={locale}>
          <PrivacyPage />
        </I18nProvider>
      ));

      expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();
      expect(getAllByRole("heading", { level: 2 })).toHaveLength(5);

      await waitFor(() => {
        expect(document.title).toBe(title);
        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);
      });
    },
  );
});

describe("journeysStore", () => {
  it("deduplicates concurrent /api/journeys fetches across multiple consumers", async () => {
    resetJourneysCacheForTests();

    const updatedJourney = {
      ...ACROSS_IBERIA_JOURNEY,
      title: {
        ...ACROSS_IBERIA_JOURNEY.title,
        en: "Across Iberia Live",
      },
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      return Response.json({ journeys: [updatedJourney] }, { status: 200 });
    });

    function DualConsumer() {
      const all = useJourneys();
      const published = usePublishedJourneys();
      return (
        <div>
          <span data-testid="all-title">{all()[0]?.title.en}</span>
          <span data-testid="published-title">{published()[0]?.title.en}</span>
        </div>
      );
    }

    const { getByTestId } = render(() => <DualConsumer />);

    await waitFor(() => {
      expect(getByTestId("all-title").textContent).toBe("Across Iberia Live");
      expect(getByTestId("published-title").textContent).toBe("Across Iberia Live");
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/journeys", {
      headers: { Accept: "application/json" },
    });
  });
});

describe("JourneyDetailPage", () => {
  it.each<{
    locale: Locale;
    heading: string;
    title: string;
    canonical: string;
    backHref: string;
    inquireHref: string;
  }>([
    {
      locale: "en",
      heading: "Across Iberia",
      title: "Across Iberia | Albatross Society",
      canonical: "https://albatross-society.org/journeys/across-iberia",
      backHref: "/journeys",
      inquireHref: "/inquire?journey=across-iberia",
    },
    {
      locale: "zh-Hans",
      heading: "漫游伊比利亚",
      title: "漫游伊比利亚 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hans/journeys/across-iberia",
      backHref: "/zh-hans/journeys",
      inquireHref: "/zh-hans/inquire?journey=across-iberia",
    },
    {
      locale: "zh-Hant",
      heading: "漫遊伊比利",
      title: "漫遊伊比利 | Albatross Society",
      canonical: "https://albatross-society.org/zh-hant/journeys/across-iberia",
      backHref: "/zh-hant/journeys",
      inquireHref: "/zh-hant/inquire?journey=across-iberia",
    },
  ])(
    "renders localized journey detail, SEO metadata, and TouristTrip JSON-LD for $locale",
    async ({ locale, heading, title, canonical, backHref, inquireHref }) => {
      const { getAllByRole, getByRole, container } = render(() => (
        <I18nProvider locale={locale}>
          <JourneyDetailPage slug="across-iberia" />
        </I18nProvider>
      ));

      expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();
      expect(container.querySelector(`a[href="${backHref}"]`)).toBeTruthy();
      expect(container.querySelector(`a[href="${inquireHref}"]`)).toBeTruthy();

      await waitFor(() => {
        expect(document.title).toBe(title);

        const canonicalEl = document.head.querySelector('link[rel="canonical"]');
        expect(canonicalEl?.getAttribute("href")).toBe(canonical);

        const alternates = readHeadAlternates();
        expect(alternates).toEqual([
          { hreflang: "en", href: "https://albatross-society.org/journeys/across-iberia" },
          {
            hreflang: "zh-Hans",
            href: "https://albatross-society.org/zh-hans/journeys/across-iberia",
          },
          {
            hreflang: "zh-Hant",
            href: "https://albatross-society.org/zh-hant/journeys/across-iberia",
          },
          { hreflang: "x-default", href: "https://albatross-society.org/journeys/across-iberia" },
        ]);

        const jsonLdScript = document.head.querySelector('script[type="application/ld+json"]');
        expect(jsonLdScript?.textContent).toBeTruthy();
        const parsed = JSON.parse(jsonLdScript?.textContent ?? "{}") as {
          "@type": string;
          name?: string;
          url?: string;
        };
        expect(parsed["@type"]).toBe("TouristTrip");
        expect(parsed.name).toBe(heading);
        expect(parsed.url).toBe(canonical);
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

describe("NotFoundPage", () => {
  it.each<{ locale: Locale; title: string; ogLocale: string; backHomeHref: string }>([
    {
      locale: "en",
      title: "Page Not Found | Albatross Society",
      ogLocale: "en_US",
      backHomeHref: "/",
    },
    {
      locale: "zh-Hant",
      title: "找不到頁面 | Albatross Society",
      ogLocale: "zh_TW",
      backHomeHref: "/zh-hant",
    },
  ])(
    "renders a 404 heading, localized back-home link, and noindex metadata for $locale",
    async ({ locale, title, ogLocale, backHomeHref }) => {
      const { getByRole } = render(() => (
        <I18nProvider locale={locale}>
          <NotFoundPage />
        </I18nProvider>
      ));

      expect(getByRole("heading", { level: 1, name: "404" })).toBeTruthy();
      expect(getByRole("link").getAttribute("href")).toBe(backHomeHref);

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
  it("returns valid localized XML sitemap for all 7 routes across 3 locales", async () => {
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
        ? `https://albatross-society.org${route}`
        : "https://albatross-society.org/";
      const zhHansLoc = `https://albatross-society.org/zh-hans${route}`;
      const zhHantLoc = `https://albatross-society.org/zh-hant${route}`;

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

describe("AdminLoginPage", () => {
  it("renders a single h1, Cloudflare Access sign-in link, and noindex/nofollow metadata", async () => {
    const { getAllByRole, getByRole } = render(() => (
      <I18nProvider locale="en">
        <AdminLoginPage />
      </I18nProvider>
    ));

    expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(getByRole("heading", { level: 1, name: "Admin Sign In" })).toBeTruthy();

    const signInLink = getByRole("link", { name: "Continue with Cloudflare Access" });
    expect(signInLink.getAttribute("href")).toBe("/admin");

    const backLink = getByRole("link", { name: "Return to Albatross Society" });
    expect(backLink.getAttribute("href")).toBe("/");

    await waitFor(() => {
      expect(document.title).toBe("Admin Sign In | Albatross Society");
      const robots = document.head.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute("content")).toBe("noindex, nofollow");
    });
  });
});
