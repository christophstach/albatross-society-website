import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { ACROSS_IBERIA_JOURNEY, type Journey } from "../content/journeys";
import { I18nProvider } from "../i18n";
import { RouteMap } from "./RouteMap";

describe("siteMediaStore and dynamic public media", () => {
  it("prefers custom stop.image over static stop media in RouteMap and generates responsive srcset for /api/media/ URLs", () => {
    const customJourney: Journey = {
      ...ACROSS_IBERIA_JOURNEY,
      // oxlint-disable-next-line oxc/no-map-spread -- the test copies one stop so the shared journey stays unchanged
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
});
