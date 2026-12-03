import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush, type Component } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { IberiaRouteMap } from "../components/IberiaRouteMap";
import { InquiryForm } from "../components/InquiryForm";
import { I18nProvider, type Locale } from "../i18n";
import NotFoundPage from "./[...404]";
import AboutPage from "./about";
import ExperiencesPage from "./experiences";
import HomePage from "./index";
import InquirePage from "./inquire";
import JourneysPage from "./journeys";
import { GET as getSitemap } from "./sitemap.xml";
import ZhHansAboutPage from "./zh-hans/about";
import ZhHansExperiencesPage from "./zh-hans/experiences";
import ZhHansHomePage from "./zh-hans/index";
import ZhHansInquirePage from "./zh-hans/inquire";
import ZhHansJourneysPage from "./zh-hans/journeys";
import ZhHantAboutPage from "./zh-hant/about";
import ZhHantExperiencesPage from "./zh-hant/experiences";
import ZhHantHomePage from "./zh-hant/index";
import ZhHantInquirePage from "./zh-hant/inquire";
import ZhHantJourneysPage from "./zh-hant/journeys";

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
      heading: "以节奏、氛围与风土雕琢的旅程。",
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
      heading: "以節奏、氛圍與風土雕琢的旅程。",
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
  it("validates required fields, submits valid inquiries, and resets cleanly", () => {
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

    expect(
      getByRole("heading", { level: 3, name: "Thank you—your inquiry has been received." }),
    ).toBeTruthy();

    fireEvent.click(getByRole("button", { name: "Submit Another Inquiry" }));
    flush();

    expect((getByLabelText("Your Name") as HTMLInputElement).value).toBe("");
    expect((getByLabelText("Email Address") as HTMLInputElement).value).toBe("");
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
      heading: "Iberian Journeys",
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

  it("re-exports all pages from zh-hans and zh-hant route entry files", () => {
    expect(ZhHansHomePage).toBe(HomePage);
    expect(ZhHantHomePage).toBe(HomePage);
    expect(ZhHansJourneysPage).toBe(JourneysPage);
    expect(ZhHantJourneysPage).toBe(JourneysPage);
    expect(ZhHansExperiencesPage).toBe(ExperiencesPage);
    expect(ZhHantExperiencesPage).toBe(ExperiencesPage);
    expect(ZhHansAboutPage).toBe(AboutPage);
    expect(ZhHantAboutPage).toBe(AboutPage);
    expect(ZhHansInquirePage).toBe(InquirePage);
    expect(ZhHantInquirePage).toBe(InquirePage);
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
  it("returns valid localized XML sitemap for all 5 routes across 3 locales", async () => {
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
    expect(urlMatches).toHaveLength(15);

    for (const route of ["", "/journeys", "/experiences", "/about", "/inquire"]) {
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
