import { cleanup, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY, type Journey } from "../content/journeys";
import { DEFAULT_SITE_MEDIA } from "../content/media";
import { I18nProvider } from "../i18n";
import JourneyDetailPage from "../pages/journeys/JourneyDetailPage";
import { JourneyCard } from "./JourneyCard";

describe("siteMediaStore and dynamic public media", () => {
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
