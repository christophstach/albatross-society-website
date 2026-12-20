import { stubDialog } from "../dialog-test-utils";
import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush, type Component } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FaqAccordion } from "../components/FaqAccordion";
import { IberiaRouteMap } from "../components/IberiaRouteMap";
import { InquiryForm } from "../components/InquiryForm";
import { JourneyDetail } from "../components/JourneyDetail";
import { JourneyCard } from "../components/JourneyCard";
import { RouteMap } from "../components/RouteMap";
import { SiteHeader } from "../components/SiteHeader";
import { ACROSS_IBERIA_JOURNEY, type Journey } from "../content/journeys";
import { DEFAULT_SITE_MEDIA } from "../content/media";
import { I18nProvider, type Locale } from "../i18n";
import {
  resetJourneysCacheForTests,
  useJourneys,
  usePublishedJourneys,
} from "../lib/journeysStore";
import {
  resetSiteMediaStoreForTests,
  resolveMediaAlt,
  useSiteMedia,
  useSiteMediaSlot,
} from "../lib/siteMediaStore";
import NotFoundPage from "./NotFoundPage";
import AboutPage from "./AboutPage";
import AdminLoginPage from "./admin/AdminLoginPage";
import ExperiencesPage from "./ExperiencesPage";
import HomePage from "./HomePage";
import InquirePage from "./InquirePage";
import JourneyDetailPage from "./journeys/JourneyDetailPage";
import JourneysPage from "./journeys/JourneysPage";
import PrivacyPage from "./PrivacyPage";
import { createAppRouter } from "../router";
import { GET as getSitemap } from "../server/api/sitemap.ts";

afterEach(() => {
  cleanup();
  flush();
  resetJourneysCacheForTests();
  resetSiteMediaStoreForTests();
  vi.restoreAllMocks();
  document.documentElement.lang = "";
  document.documentElement.dir = "";
  window.history.replaceState(null, "", "/");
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

    fireEvent.click(getByRole("button", { name: "Next stop" }));
    flush();
    expect(getByRole("tabpanel").textContent).toContain("Sotogrande & Andalusia");

    fireEvent.click(getByRole("button", { name: "Previous stop" }));
    flush();
    expect(algarveTab.getAttribute("aria-selected")).toBe("true");
  });
});

describe("InquiryForm", () => {
  it("validates required fields, submits valid inquiries via POST /api/inquiries, and resets cleanly", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/api/inquiries")) {
        return Response.json({ ok: true, id: "inq-test-1" }, { status: 201 });
      }
      return Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] }, { status: 200 });
    });

    const { getByRole, getByLabelText, getAllByRole, queryAllByRole } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="test-inquiry" />
      </I18nProvider>
    ));

    const submitButton = getByRole("button", { name: "Send Inquiry" });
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
      expect(document.activeElement).toBe(
        getByRole("heading", { level: 3, name: "Thank You — Your Note Is In" }),
      );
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

    fireEvent.click(getByRole("button", { name: "Send Another Note" }));
    flush();

    expect(document.activeElement).toBe(getByLabelText("Your Name"));
    expect((getByLabelText("Your Name") as HTMLInputElement).value).toBe("");
    expect((getByLabelText("Email Address") as HTMLInputElement).value).toBe("");
  });

  it("checks server limits before sending, including the trip focus prefix", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({}));
    const { getByLabelText, getByRole, getAllByRole } = render(() => <InquiryForm />);
    const name = getByLabelText("Your Name");
    const email = getByLabelText("Email Address");
    const message = getByLabelText("Notes & Courses on Your List");
    const submit = getByRole("button", { name: "Send Inquiry" });
    fireEvent.input(name, { target: { value: "A".repeat(121) } });
    fireEvent.input(email, { target: { value: "a".repeat(195) + "@b.com" } });
    fireEvent.input(message, { target: { value: "m".repeat(4000) } });
    flush();
    fireEvent.click(submit);
    flush();
    expect(getAllByRole("alert")).toHaveLength(3);
    expect(document.activeElement).toBe(name);
    fireEvent.input(name, { target: { value: "Claire" } });
    fireEvent.input(email, { target: { value: "claire@example.com" } });
    flush();
    fireEvent.click(submit);
    flush();
    expect(document.activeElement).toBe(message);
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/inquiries")).toBe(false);
  });

  it("keeps the selected journey when the catalog refreshes after page load", async () => {
    const refreshed = {
      ...ACROSS_IBERIA_JOURNEY,
      title: { ...ACROSS_IBERIA_JOURNEY.title, en: "Updated Iberia" },
    };
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ journeys: [refreshed] }),
    );
    const { getByLabelText, getByRole } = render(() => (
      <InquiryForm initialJourney="across-iberia" />
    ));
    const select = getByLabelText("Journey of Interest") as HTMLSelectElement;
    await waitFor(() => {
      expect(getByRole("option", { name: "Updated Iberia" })).toBeTruthy();
    });
    expect(select.value).toBe("across-iberia");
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
      return Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] }, { status: 200 });
    });

    const { getByRole, getByLabelText } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="emphasis-inquiry" />
      </I18nProvider>
    ));

    fireEvent.input(getByLabelText("Your Name"), { target: { value: "Daniel Tan" } });
    fireEvent.input(getByLabelText("Email Address"), { target: { value: "daniel@example.com" } });
    fireEvent.click(getByLabelText(/Autumn/i));
    fireEvent.click(getByLabelText(/3–7 Guests/i));
    fireEvent.change(getByLabelText("Trip Focus"), {
      target: { value: "parallel-program" },
    });
    fireEvent.input(getByLabelText("Notes & Courses on Your List"), {
      target: { value: "Traveling with my non-golfing spouse." },
    });
    flush();

    fireEvent.click(getByRole("button", { name: "Send Inquiry" }));
    flush();

    await waitFor(() => {
      expect(document.activeElement).toBe(
        getByRole("heading", { level: 3, name: "Thank You — Your Note Is In" }),
      );
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === "/api/inquiries" && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
    expect(JSON.parse(String(postCall?.[1]?.body))).toMatchObject({
      name: "Daniel Tan",
      email: "daniel@example.com",
      preferredSeason: "autumn",
      groupSize: "small-group",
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

describe("SiteHeader", () => {
  it("opens and closes the mobile drawer via hamburger button, close button, and native cancel", () => {
    const { getByRole, container } = render(() => (
      <I18nProvider locale="en">
        <SiteHeader />
      </I18nProvider>
    ));

    const menuBtn = getByRole("button", { name: "Open navigation menu" });
    const drawer = container.querySelector<HTMLDialogElement>("#mobile-navigation-drawer")!;
    stubDialog(drawer);

    expect(menuBtn.getAttribute("aria-expanded")).toBe("false");
    expect(drawer.open).toBe(false);

    fireEvent.click(menuBtn);
    flush();

    expect(menuBtn.getAttribute("aria-expanded")).toBe("true");
    expect(drawer.open).toBe(true);

    const closeBtn = container.querySelector(".mobile-drawer__close") as HTMLButtonElement;
    expect(document.activeElement).toBe(closeBtn);
    fireEvent.click(closeBtn);
    flush();

    expect(menuBtn.getAttribute("aria-expanded")).toBe("false");
    expect(drawer.open).toBe(false);

    fireEvent.click(menuBtn);
    flush();
    expect(drawer.open).toBe(true);

    fireEvent(drawer, new Event("cancel"));
    flush();
    expect(drawer.open).toBe(false);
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

  it("omits empty journey facts, stops and inclusions", () => {
    const empty = { en: "", "zh-Hans": "", "zh-Hant": "" };
    const journey = { ...ACROSS_IBERIA_JOURNEY, season: empty, stops: [], inclusions: [] };
    const { container } = render(() => <JourneyDetail journey={journey} />);
    expect(container.querySelectorAll(".journey-facts__item")).toHaveLength(3);
    expect(container.querySelector("#journey-itinerary-heading")).toBeNull();
    expect(container.querySelector("#journey-inclusions-heading")).toBeNull();
  });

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

  it("registers all localized routes in the generated TanStack route tree", () => {
    const childRoutes = Object.keys(createAppRouter("/").routesById);
    for (const expected of [
      "/",
      "/about",
      "/experiences",
      "/inquire",
      "/privacy",
      "/journeys/",
      "/journeys/$slug",
      "/zh-hans/",
      "/zh-hans/about",
      "/zh-hans/experiences",
      "/zh-hans/inquire",
      "/zh-hans/privacy",
      "/zh-hans/journeys/",
      "/zh-hans/journeys/$slug",
      "/zh-hant/",
      "/zh-hant/about",
      "/zh-hant/experiences",
      "/zh-hant/inquire",
      "/zh-hant/privacy",
      "/zh-hant/journeys/",
      "/zh-hant/journeys/$slug",
    ]) {
      expect(childRoutes).toContain(expected);
    }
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

function DualMediaConsumer() {
  const all = useSiteMedia();
  const hero = useSiteMediaSlot("home.hero");
  const about = useSiteMediaSlot("about.editorial");
  return (
    <div>
      <span data-testid="hero-url">{hero().url}</span>
      <span data-testid="hero-all-url">{all()["home.hero"].url}</span>
      <span data-testid="hero-srcset">{hero().srcSet ?? "none"}</span>
      <span data-testid="about-url">{about().url}</span>
    </div>
  );
}

describe("siteMediaStore and dynamic public media", () => {
  it("deduplicates /api/site-media fetches, merges valid slots, ignores unsafe URLs, and resolves localized alt", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === "/api/site-media") {
        return Response.json(
          {
            slots: {
              "home.hero": {
                url: "/api/media/hero-custom.webp",
                key: "hero-custom.webp",
                alt: {
                  en: "Custom Hero EN",
                  "zh-Hans": "自定义主图",
                  "zh-Hant": "",
                },
              },
              "about.editorial": {
                url: "javascript:alert(1)",
              },
            },
          },
          { status: 200 },
        );
      }
      return Response.json({ journeys: [] }, { status: 200 });
    });

    const { getByTestId } = render(() => <DualMediaConsumer />);

    await waitFor(() => {
      expect(getByTestId("hero-url").textContent).toBe("/api/media/hero-custom.webp");
      expect(getByTestId("hero-all-url").textContent).toBe("/api/media/hero-custom.webp");
      expect(getByTestId("hero-srcset").textContent).toBe("none");
      expect(getByTestId("about-url").textContent).toBe(DEFAULT_SITE_MEDIA["about.editorial"].url);
    });

    const siteMediaCalls = fetchMock.mock.calls.filter(
      ([url]) => String(url) === "/api/site-media",
    );
    expect(siteMediaCalls).toHaveLength(1);

    const sampleImage = {
      url: "/api/media/hero-custom.webp",
      alt: { en: "Custom Hero EN", "zh-Hans": "自定义主图", "zh-Hant": "   " },
    };
    expect(resolveMediaAlt(sampleImage, "en", "Fallback")).toBe("Custom Hero EN");
    expect(resolveMediaAlt(sampleImage, "zh-Hans", "Fallback")).toBe("自定义主图");
    expect(resolveMediaAlt(sampleImage, "zh-Hant", "Fallback")).toBe("Fallback");
    expect(resolveMediaAlt(undefined, "en", "Fallback")).toBe("Fallback");
  });

  it("wires custom site-media slots into HomePage, ExperiencesPage, and AboutPage with responsive /api/media/ srcset", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === "/api/site-media") {
        return Response.json(
          {
            slots: {
              "home.hero": {
                url: "/api/media/custom-hero.webp",
                alt: { en: "Sunset over Iberian links", "zh-Hans": "", "zh-Hant": "" },
              },
              "home.pillar.gastronomy": {
                url: "/api/media/custom-pillar-gastronomy.webp",
              },
              "experiences.golf": {
                url: "/api/media/custom-exp-golf.webp",
              },
              "about.editorial": {
                url: "https://cdn.example.com/custom-about.webp",
                alt: { en: "Courtyard morning light", "zh-Hans": "", "zh-Hant": "" },
              },
            },
          },
          { status: 200 },
        );
      }
      return Response.json({ journeys: [] }, { status: 200 });
    });

    const { container: homeContainer } = render(() => (
      <I18nProvider locale="en">
        <HomePage />
      </I18nProvider>
    ));

    await waitFor(() => {
      const heroImg = homeContainer.querySelector("img.hero__image");
      expect(heroImg?.getAttribute("src")).toBe("/api/media/custom-hero.webp");
      expect(heroImg?.getAttribute("srcset")).toBe(
        "/api/media/custom-hero.webp?w=640 640w, /api/media/custom-hero.webp?w=960 960w, /api/media/custom-hero.webp?w=1200 1200w, /api/media/custom-hero.webp?w=1600 1600w",
      );
      expect(heroImg?.getAttribute("alt")).toBe("Sunset over Iberian links");

      const ogImage = document.head.querySelector('meta[property="og:image"]');
      expect(ogImage?.getAttribute("content")).toBe(
        "https://albatross-society.com/images/og/home-v1.jpg",
      );

      const firstPillarImg = homeContainer.querySelector("img.home-experience-image");
      expect(firstPillarImg?.getAttribute("src")).toBe("/api/media/custom-pillar-gastronomy.webp");
      expect(firstPillarImg?.getAttribute("srcset")).toContain(
        "/api/media/custom-pillar-gastronomy.webp?w=640 640w",
      );
    });

    cleanup();
    flush();

    const { container: expContainer } = render(() => (
      <I18nProvider locale="en">
        <ExperiencesPage />
      </I18nProvider>
    ));

    const firstExpImg = expContainer.querySelector("img.split-feature__image");
    expect(firstExpImg?.getAttribute("src")).toBe("/api/media/custom-exp-golf.webp");
    expect(firstExpImg?.getAttribute("srcset")).toContain(
      "/api/media/custom-exp-golf.webp?w=640 640w",
    );

    cleanup();
    flush();

    const { container: aboutContainer } = render(() => (
      <I18nProvider locale="en">
        <AboutPage />
      </I18nProvider>
    ));

    const aboutImg = aboutContainer.querySelector("img.split-feature__image");
    expect(aboutImg?.getAttribute("src")).toBe("https://cdn.example.com/custom-about.webp");
    expect(aboutImg?.getAttribute("srcset")).toBeNull();
    expect(aboutImg?.getAttribute("alt")).toBe("Courtyard morning light");
  });

  it("prefers custom stop.image over static stop media in RouteMap and generates responsive srcset for /api/media/ URLs", () => {
    const customJourney: Journey = {
      ...ACROSS_IBERIA_JOURNEY,
      stops: ACROSS_IBERIA_JOURNEY.stops.map((stop, idx) =>
        idx === 0
          ? {
              ...stop,
              image: {
                url: "/api/media/lisbon-custom.webp",
                alt: {
                  en: "Custom Lisbon view",
                  "zh-Hans": "里斯本定制图",
                  "zh-Hant": "里斯本定製圖",
                },
              },
            }
          : stop,
      ),
    };

    const { container, getByRole } = render(() => (
      <I18nProvider locale="en">
        <RouteMap journey={customJourney} />
      </I18nProvider>
    ));

    const firstStopImg = container.querySelector("img.route-map__stop-image");
    expect(firstStopImg?.getAttribute("src")).toBe("/api/media/lisbon-custom.webp");
    expect(firstStopImg?.getAttribute("srcset")).toContain(
      "/api/media/lisbon-custom.webp?w=640 640w",
    );
    expect(firstStopImg?.getAttribute("alt")).toBe("Custom Lisbon view");

    // Switch to second stop (no custom stop.image -> falls back to static media with srcset)
    fireEvent.click(getByRole("tab", { name: /Comporta & the Algarve/i }));
    flush();

    const secondStopImg = container.querySelector("img.route-map__stop-image");
    expect(secondStopImg?.getAttribute("src")).toBe("/images/iberia-comporta-dunes.webp");
    expect(secondStopImg?.getAttribute("srcset")).toContain("iberia-comporta-dunes-sm.webp");
  });

  it("renders JourneyCard and JourneyDetailPage coverImage cleanly with responsive srcset and falls back when unset", async () => {
    const customNoCoverJourney: Journey = {
      ...ACROSS_IBERIA_JOURNEY,
      slug: "custom-route",
    };
    const { container: noCoverContainer } = render(() => (
      <I18nProvider locale="en">
        <JourneyCard journey={customNoCoverJourney} />
      </I18nProvider>
    ));
    expect(noCoverContainer.querySelector(".journey-card__media")).toBeNull();

    cleanup();
    flush();

    const { container: flagshipFallbackContainer } = render(() => (
      <I18nProvider locale="en">
        <JourneyCard journey={ACROSS_IBERIA_JOURNEY} />
      </I18nProvider>
    ));
    expect(
      flagshipFallbackContainer.querySelector("img.journey-card__image")?.getAttribute("src"),
    ).toBe(DEFAULT_SITE_MEDIA["home.featured"].url);

    cleanup();
    flush();

    const journeyWithCover: Journey = {
      ...ACROSS_IBERIA_JOURNEY,
      coverImage: {
        url: "/api/media/iberia-cover.webp",
        alt: {
          en: "Iberian coast at dawn",
          "zh-Hans": "黎明时的伊比利亚海岸",
          "zh-Hant": "黎明時的伊比利海岸",
        },
      },
    };

    const { container: withCoverContainer } = render(() => (
      <I18nProvider locale="en">
        <JourneyCard journey={journeyWithCover} />
      </I18nProvider>
    ));
    const cardImg = withCoverContainer.querySelector("img.journey-card__image");
    expect(cardImg?.getAttribute("src")).toBe("/api/media/iberia-cover.webp");
    expect(cardImg?.getAttribute("srcset")).toContain("/api/media/iberia-cover.webp?w=640 640w");
    expect(cardImg?.getAttribute("alt")).toBe("Iberian coast at dawn");

    cleanup();
    flush();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === "/api/journeys") {
        return Response.json({ journeys: [journeyWithCover] }, { status: 200 });
      }
      return Response.json({ slots: {} }, { status: 200 });
    });

    const { container: detailContainer } = render(() => (
      <I18nProvider locale="en">
        <JourneyDetailPage slug="across-iberia" />
      </I18nProvider>
    ));

    await waitFor(() => {
      const heroBannerImg = detailContainer.querySelector("img.journey-hero-media__image");
      expect(heroBannerImg?.getAttribute("src")).toBe("/api/media/iberia-cover.webp");
      expect(heroBannerImg?.getAttribute("srcset")).toContain(
        "/api/media/iberia-cover.webp?w=640 640w",
      );
      expect(heroBannerImg?.getAttribute("alt")).toBe("Iberian coast at dawn");

      const ogImage = document.head.querySelector('meta[property="og:image"]');
      expect(ogImage?.getAttribute("content")).toBe(
        "https://albatross-society.com/images/og/covers/across-iberia-v1/iberia-cover.webp.jpg",
      );
    });
  });
});
