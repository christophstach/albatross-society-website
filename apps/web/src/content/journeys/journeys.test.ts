// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SUPPORTED_LOCALES } from "../../i18n";
import {
  ACROSS_IBERIA_JOURNEY,
  JOURNEYS,
  getFeaturedJourneys,
  getJourneyBySlug,
  getLocalizedText,
  getPublishedJourneySlugs,
  getPublishedJourneys,
  type LocalizedText,
} from "./index";

function expectNonEmptyLocalizedText(text: LocalizedText, fieldPath: string) {
  for (const locale of SUPPORTED_LOCALES) {
    const value = getLocalizedText(text, locale);
    expect(value.trim().length, `${fieldPath} [${locale}] should be non-empty`).toBeGreaterThan(0);
  }
}

describe("journeys content registry", () => {
  it("contains unique slugs across all journeys", () => {
    const slugs = JOURNEYS.map((journey) => journey.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("publishes only across-iberia for now", () => {
    const published = getPublishedJourneys();
    expect(published).toHaveLength(1);
    expect(published[0]?.slug).toBe("across-iberia");
    expect(getPublishedJourneySlugs()).toEqual(["across-iberia"]);
    expect(getFeaturedJourneys()).toEqual([ACROSS_IBERIA_JOURNEY]);
  });

  it("resolves published journeys by slug and returns undefined for unknown slugs", () => {
    expect(getJourneyBySlug("across-iberia")).toBe(ACROSS_IBERIA_JOURNEY);
    expect(getJourneyBySlug("unknown-journey")).toBeUndefined();
    expect(getJourneyBySlug("")).toBeUndefined();
  });

  it("provides non-empty localized copy for en, zh-Hans, and zh-Hant across all fields", () => {
    for (const journey of JOURNEYS) {
      expectNonEmptyLocalizedText(journey.region, `${journey.slug}.region`);
      expectNonEmptyLocalizedText(journey.duration, `${journey.slug}.duration`);
      expectNonEmptyLocalizedText(journey.season, `${journey.slug}.season`);
      expectNonEmptyLocalizedText(journey.groupSize, `${journey.slug}.groupSize`);
      expectNonEmptyLocalizedText(journey.eyebrow, `${journey.slug}.eyebrow`);
      expectNonEmptyLocalizedText(journey.title, `${journey.slug}.title`);
      expectNonEmptyLocalizedText(journey.subtitle, `${journey.slug}.subtitle`);
      expectNonEmptyLocalizedText(journey.summary, `${journey.slug}.summary`);
      expectNonEmptyLocalizedText(journey.mapEyebrow, `${journey.slug}.mapEyebrow`);
      expectNonEmptyLocalizedText(journey.mapHeading, `${journey.slug}.mapHeading`);
      expectNonEmptyLocalizedText(journey.mapIntro, `${journey.slug}.mapIntro`);
      expectNonEmptyLocalizedText(journey.metaTitle, `${journey.slug}.metaTitle`);
      expectNonEmptyLocalizedText(journey.metaDescription, `${journey.slug}.metaDescription`);
      expectNonEmptyLocalizedText(journey.map.ariaLabel, `${journey.slug}.map.ariaLabel`);

      for (const stop of journey.stops) {
        expectNonEmptyLocalizedText(stop.number, `${journey.slug}.stops.${stop.id}.number`);
        expectNonEmptyLocalizedText(stop.region, `${journey.slug}.stops.${stop.id}.region`);
        expectNonEmptyLocalizedText(stop.title, `${journey.slug}.stops.${stop.id}.title`);
        expectNonEmptyLocalizedText(stop.summary, `${journey.slug}.stops.${stop.id}.summary`);
        expectNonEmptyLocalizedText(stop.golf, `${journey.slug}.stops.${stop.id}.golf`);
        expectNonEmptyLocalizedText(stop.culture, `${journey.slug}.stops.${stop.id}.culture`);
        expectNonEmptyLocalizedText(stop.stay, `${journey.slug}.stops.${stop.id}.stay`);
      }

      for (const inclusion of journey.inclusions) {
        expectNonEmptyLocalizedText(
          inclusion.title,
          `${journey.slug}.inclusions.${inclusion.id}.title`,
        );
        expectNonEmptyLocalizedText(
          inclusion.body,
          `${journey.slug}.inclusions.${inclusion.id}.body`,
        );
      }
    }
  });

  it("matches every map stopId to a valid stop in the journey", () => {
    for (const journey of JOURNEYS) {
      const stopIds = new Set(journey.stops.map((stop) => stop.id));
      expect(stopIds.size).toBe(journey.stops.length);

      for (const mapStop of journey.map.stops) {
        expect(stopIds.has(mapStop.stopId)).toBe(true);
      }
    }
  });
});
