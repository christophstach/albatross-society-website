import { cleanup, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SITE_MEDIA } from "../content/media";
import { I18nProvider } from "../i18n";
import AboutPage from "../pages/AboutPage";
import ExperiencesPage from "../pages/ExperiencesPage";
import HomePage from "../pages/HomePage";
import {
  resetSiteMediaStoreForTests,
  resolveMediaAlt,
  useSiteMedia,
  useSiteMediaSlot,
} from "./siteMediaStore";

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

  it("keeps the default of an unreadable slot, and all defaults without a list", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({
        slots: { "home.hero": { url: 7 }, "about.editorial": { url: "/api/media/new.webp" } },
      }),
    );
    const first = render(() => <DualMediaConsumer />);
    await waitFor(() => {
      expect(first.getByTestId("about-url").textContent).toBe("/api/media/new.webp");
    });
    expect(first.getByTestId("hero-url").textContent).toBe(DEFAULT_SITE_MEDIA["home.hero"].url);
    cleanup();
    resetSiteMediaStoreForTests();

    fetchMock.mockClear().mockImplementation(async () => Response.json({ slots: [] }));
    const second = render(() => <DualMediaConsumer />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    await fetchMock.mock.results[0]?.value;
    expect(second.getByTestId("about-url").textContent).toBe(
      DEFAULT_SITE_MEDIA["about.editorial"].url,
    );
  });

  it("ignores a response that arrives after the store was reset", async () => {
    const pending: ((response: Response) => void)[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Promise<Response>((resolve) => {
          pending.push(resolve);
        }),
    );
    const respond = (index: number, url: string) => {
      pending[index]?.(Response.json({ slots: { "home.hero": { url } } }));
    };

    render(() => <DualMediaConsumer />);
    await waitFor(() => {
      expect(pending).toHaveLength(1);
    });
    cleanup();
    resetSiteMediaStoreForTests();

    const { getByTestId } = render(() => <DualMediaConsumer />);
    await waitFor(() => {
      expect(pending).toHaveLength(2);
    });
    respond(0, "/api/media/stale.webp");
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(getByTestId("hero-url").textContent).toBe(DEFAULT_SITE_MEDIA["home.hero"].url);

    respond(1, "/api/media/current.webp");
    await waitFor(() => {
      expect(getByTestId("hero-url").textContent).toBe("/api/media/current.webp");
    });
  });
});
