import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import type { Component } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider, type Locale } from "../i18n";
import NotFoundPage from "./NotFoundPage";
import AboutPage from "./AboutPage";
import AdminLoginPage from "./admin/AdminLoginPage";
import ExperiencesPage from "./ExperiencesPage";
import HomePage from "./HomePage";
import InquirePage from "./InquirePage";
import JourneyDetailPage from "./journeys/JourneyDetailPage";
import JourneysPage from "./journeys/JourneysPage";
import PrivacyPage from "./PrivacyPage";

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
      heading: "Private Golf Journeys",
      title: "Private Golf Journeys | Albatross Society",
      canonical: "https://albatross-society.com/journeys",
    },
    {
      name: "ExperiencesPage",
      Component: ExperiencesPage,
      heading: "Experiences",
      title: "Golf, Dining & Cultural Experiences | Albatross Society",
      canonical: "https://albatross-society.com/experiences",
    },
    {
      name: "AboutPage",
      Component: AboutPage,
      heading: "Albatross Society",
      title: "Our Golf Travel Consultants | Albatross Society",
      canonical: "https://albatross-society.com/about",
    },
    {
      name: "InquirePage",
      Component: InquirePage,
      heading: "Private Inquiry",
      title: "Plan a Private Golf Trip | Albatross Society",
      canonical: "https://albatross-society.com/inquire",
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

  it("respects an empty published catalog without advertising a fallback trip", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ journeys: [] }));
    const { container } = render(() => (
      <>
        <HomePage />
        <JourneysPage />
      </>
    ));
    await waitFor(() => {
      expect(container.querySelector(".journey-card")).toBeNull();
      expect(container.querySelector("#home-route-heading")).toBeNull();
      expect(container.textContent).toContain("No journeys are available");
    });
  });

  it("renders JourneysPage catalog with single-tour modifier, card links, and bespoke section", () => {
    const { container, getByRole } = render(() => (
      <I18nProvider locale="en">
        <JourneysPage />
      </I18nProvider>
    ));

    expect(container.querySelector(".journey-catalog.journey-catalog--single")).toBeTruthy();
    expect(container.querySelector("h2.journey-card__title")).toBeTruthy();
    expect(container.querySelector(".journey-card__image")?.getAttribute("fetchpriority")).toBe(
      "high",
    );
    expect(container.querySelector(".journey-card__kicker")?.textContent).toBe(
      "Portugal & Spain · 10–14 Days",
    );
    expect(getByRole("link", { name: "Explore Journey" }).getAttribute("href")).toBe(
      "/journeys/across-iberia",
    );
    expect(getByRole("link", { name: "Plan a Bespoke Journey" }).getAttribute("href")).toBe(
      "/inquire?journey=bespoke",
    );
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
      canonical: "https://albatross-society.com/privacy",
    },
    {
      locale: "zh-Hans",
      heading: "隐私与保密承诺",
      title: "隐私与保密承诺 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hans/privacy",
    },
    {
      locale: "zh-Hant",
      heading: "隱私與保密承諾",
      title: "隱私與保密承諾 | Albatross Society",
      canonical: "https://albatross-society.com/zh-hant/privacy",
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

describe("AdminLoginPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it.each([
    ["unauthorized", "does not have admin access"],
    ["access_denied", "Google sign-in was cancelled"],
    ["not_configured", "temporarily unavailable"],
    ["unknown-error", "Unable to sign in"],
  ])("explains the %s callback error", (error, message) => {
    window.history.replaceState(null, "", "/admin/login?error=" + error);
    const { getByRole } = render(() => <AdminLoginPage />);
    expect(getByRole("alert").textContent).toContain(message);
    expect(getByRole("button", { name: "Sign in with Google" }).hasAttribute("disabled")).toBe(
      false,
    );
  });

  it("opens Google's account selection page after starting sign-in", async () => {
    const url = "https://accounts.google.com/o/oauth2/v2/auth";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ url }));
    const { getByRole } = render(() => <AdminLoginPage />);
    const button = getByRole("button", { name: "Sign in with Google" });
    const replace = vi.fn();
    vi.stubGlobal(
      "window",
      Object.create(window, { location: { value: { replace, search: "" } } }),
    );
    fireEvent.click(button);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(url));
  });

  it.each([429, 503, 500, 200])(
    "handles failed or unsafe sign-in responses (%i)",
    async (status) => {
      const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(
          Response.json(
            { url: "https://accounts.google.com.example.org", error: "Private details" },
            { status },
          ),
        );
      const { getByRole } = render(() => <AdminLoginPage />);
      const button = getByRole("button", { name: "Sign in with Google" });
      fireEvent.click(button);
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/auth/sign-in/google",
        expect.objectContaining({
          method: "POST",
          credentials: "same-origin",
          redirect: "error",
        }),
      );
      await waitFor(() => {
        expect(getByRole("alert").textContent).toContain(
          status === 503 || status === 429 ? "temporarily unavailable" : "Unable to sign in",
        );
        expect(getByRole("alert").textContent).not.toContain("Private details");
        expect(button.hasAttribute("disabled")).toBe(false);
      });
    },
  );

  it("renders a single h1, Google sign-in button, and noindex/nofollow metadata", async () => {
    const { container, getAllByRole, getByRole } = render(() => (
      <I18nProvider locale="en">
        <AdminLoginPage />
      </I18nProvider>
    ));

    expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(getByRole("heading", { level: 1, name: "Admin Sign In" })).toBeTruthy();

    expect(getAllByRole("button")).toHaveLength(1);
    expect(container.querySelector("input")).toBeNull();
    expect(getByRole("button", { name: "Sign in with Google" }).hasAttribute("disabled")).toBe(
      false,
    );

    const backLink = getByRole("link", { name: "Return to Albatross Society" });
    expect(backLink.getAttribute("href")).toBe("/");

    await waitFor(() => {
      expect(document.title).toBe("Admin Sign In | Albatross Society");
      const robots = document.head.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute("content")).toBe("noindex, nofollow");
    });
  });
});
