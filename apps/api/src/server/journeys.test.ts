import { describe, expect, it } from "vitest";
import { ACROSS_IBERIA_JOURNEY, JOURNEYS } from "@albatross/web/content/journeys";
import {
  getPublicJourneyBySlug,
  listPublicJourneys,
  listPublishedJourneySlugsFromDb,
  validateJourneyInput,
} from "./journeys.ts";

function buildValidJourneyInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...ACROSS_IBERIA_JOURNEY,
    sortOrder: 0,
    ...overrides,
  };
}

describe("src/server/journeys", () => {
  describe("validateJourneyInput", () => {
    it("accepts a valid journey payload", () => {
      const result = validateJourneyInput(buildValidJourneyInput({ slug: "  scotland-links  " }));
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.slug).toBe("scotland-links");
        expect(result.data.sortOrder).toBe(0);
        expect(result.data.title.en).toBe("Across Iberia");
      }
    });

    it("rejects non-object payloads", () => {
      expect(validateJourneyInput(null).ok).toBe(false);
      expect(validateJourneyInput([]).ok).toBe(false);
      expect(validateJourneyInput("journey").ok).toBe(false);
    });

    it("rejects invalid slugs", () => {
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "a" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "a".repeat(81) })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "Across-Iberia" })).ok).toBe(
        false,
      );
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "across--iberia" })).ok).toBe(
        false,
      );
      expect(validateJourneyInput(buildValidJourneyInput({ slug: "-leading" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ slug: 123 })).ok).toBe(false);
    });

    it("rejects invalid status, featured, and sortOrder values", () => {
      expect(validateJourneyInput(buildValidJourneyInput({ status: "archived" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ featured: "true" })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ sortOrder: 1.5 })).ok).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ sortOrder: Number.NaN })).ok).toBe(
        false,
      );
      expect(
        validateJourneyInput(buildValidJourneyInput({ sortOrder: Number.POSITIVE_INFINITY })).ok,
      ).toBe(false);
      expect(validateJourneyInput(buildValidJourneyInput({ sortOrder: "0" })).ok).toBe(false);
    });

    it("requires non-empty title in all three locales", () => {
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            title: { en: "   ", "zh-Hans": "标题", "zh-Hant": "標題" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            title: { en: "Title", "zh-Hans": "", "zh-Hant": "標題" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            title: { en: "Title", "zh-Hans": "标题", "zh-Hant": "  " },
          }),
        ).ok,
      ).toBe(false);
    });

    it("allows draft journeys when at least one locale has a non-empty title", () => {
      const enOnly = validateJourneyInput(
        buildValidJourneyInput({
          status: "draft",
          title: { en: "Draft Title", "zh-Hans": "", "zh-Hant": "   " },
        }),
      );
      expect(enOnly.ok).toBe(true);
      if (enOnly.ok) {
        expect(enOnly.data.title).toEqual({ en: "Draft Title", "zh-Hans": "", "zh-Hant": "" });
      }

      const zhHansOnly = validateJourneyInput(
        buildValidJourneyInput({
          status: "draft",
          title: { en: "  ", "zh-Hans": "草稿标题", "zh-Hant": "" },
        }),
      );
      expect(zhHansOnly.ok).toBe(true);
      if (zhHansOnly.ok) {
        expect(zhHansOnly.data.title).toEqual({ en: "", "zh-Hans": "草稿标题", "zh-Hant": "" });
      }
    });

    it("rejects draft journeys when all three title locales are empty or whitespace", () => {
      const result = validateJourneyInput(
        buildValidJourneyInput({
          status: "draft",
          title: { en: "   ", "zh-Hans": "", "zh-Hant": "\t" },
        }),
      );
      expect(result).toEqual({
        ok: false,
        error: "title must be non-empty in at least one locale (en, zh-Hans, or zh-Hant).",
      });
    });

    it("requires non-empty title in all three locales for coming-soon journeys", () => {
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            status: "coming-soon",
            title: { en: "Coming Soon", "zh-Hans": "", "zh-Hant": "即將推出" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            status: "coming-soon",
            title: { en: "Coming Soon", "zh-Hans": "即将推出", "zh-Hant": "  " },
          }),
        ).ok,
      ).toBe(false);
    });

    it("rejects malformed localized text, touristTypes, stops, inclusions, and map fields", () => {
      expect(validateJourneyInput(buildValidJourneyInput({ region: { en: "Spain" } })).ok).toBe(
        false,
      );
      expect(
        validateJourneyInput(buildValidJourneyInput({ touristTypes: ["Golfers", 42] })).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            stops: [{ ...ACROSS_IBERIA_JOURNEY.stops[0], id: "  " }],
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            inclusions: [{ ...ACROSS_IBERIA_JOURNEY.inclusions[0], id: "" }],
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            map: { ...ACROSS_IBERIA_JOURNEY.map, routeLength: -1 },
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            map: {
              ...ACROSS_IBERIA_JOURNEY.map,
              stops: [{ ...ACROSS_IBERIA_JOURNEY.map.stops[0], labelAnchor: "center" }],
            },
          }),
        ).ok,
      ).toBe(false);
      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            map: {
              ...ACROSS_IBERIA_JOURNEY.map,
              coordinateLabels: [{ x: 10, y: 20, text: "42°N", anchor: "invalid" }],
            },
          }),
        ).ok,
      ).toBe(false);
    });

    it("accepts valid coverImage and stop image fields and rejects unsafe URLs", () => {
      const valid = validateJourneyInput(
        buildValidJourneyInput({
          coverImage: {
            url: "/api/media/iberia-cover.webp",
            key: "iberia-cover.webp",
            alt: { en: "Iberia coast", "zh-Hans": "伊比利亚海岸", "zh-Hant": "伊比利亞海岸" },
          },
          stops: ACROSS_IBERIA_JOURNEY.stops.map((stop, idx) =>
            idx === 0
              ? {
                  ...stop,
                  image: {
                    url: "https://cdn.albatross-society.com/stop-1.webp",
                  },
                }
              : stop,
          ),
        }),
      );
      expect(valid.ok).toBe(true);
      if (valid.ok) {
        expect(valid.data.coverImage?.url).toBe("/api/media/iberia-cover.webp");
        expect(valid.data.stops[0]?.image?.url).toBe(
          "https://cdn.albatross-society.com/stop-1.webp",
        );
      }

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            coverImage: { url: "javascript:alert(1)" },
          }),
        ).ok,
      ).toBe(false);

      expect(
        validateJourneyInput(
          buildValidJourneyInput({
            stops: [
              {
                ...ACROSS_IBERIA_JOURNEY.stops[0],
                image: { url: "data:image/png;base64,AAAA" },
              },
            ],
          }),
        ).ok,
      ).toBe(false);
    });
  });

  describe("static fallbacks without DB", () => {
    it("returns static journeys when db is undefined", async () => {
      const publicJourneys = await listPublicJourneys();
      expect(publicJourneys).toEqual(JOURNEYS);

      const iberia = await getPublicJourneyBySlug("across-iberia");
      expect(iberia?.slug).toBe("across-iberia");

      const missing = await getPublicJourneyBySlug("does-not-exist");
      expect(missing).toBeUndefined();

      const slugs = await listPublishedJourneySlugsFromDb();
      expect(slugs).toEqual(["across-iberia"]);
    });
  });
});
