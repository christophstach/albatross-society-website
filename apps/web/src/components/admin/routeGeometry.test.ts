import { assert, describe, expect, it } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../../content/journeys/across-iberia";
import type {
  JourneyInclusion,
  JourneyMapConfig,
  JourneyMapStop,
  JourneyStop,
  LocalizedText,
} from "../../content/journeys/types";
import {
  MAP_PRESETS,
  applyMapPresetToConfig,
  detectMapPresetId,
  getMapPresetById,
  type MapPresetId,
} from "./mapPresets";
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  clampMapPoint,
  computeLabelPlacement,
  computeLocaleCompleteness,
  computeRouteCurvePath,
  computeStopProgresses,
  detectLabelPlacement,
  ensureUniqueId,
  slugify,
  suggestNextStopPosition,
  syncMapConfigWithStops,
  type LabelPlacement,
} from "./routeGeometry";

function makeText(en: string, zhHans = "", zhHant = ""): LocalizedText {
  return {
    en,
    "zh-Hans": zhHans,
    "zh-Hant": zhHant,
  };
}

function makeStop(id: string, title = id): JourneyStop {
  return {
    id,
    number: makeText("01", "01", "01"),
    region: makeText("Region", "区域", "區域"),
    title: makeText(title, title, title),
    summary: makeText("Summary", "简介", "簡介"),
    golf: makeText("Golf", "高尔夫", "高爾夫"),
    culture: makeText("Culture", "文化", "文化"),
    stay: makeText("Stay", "住宿", "住宿"),
  };
}

function makeInclusion(id: string, title: LocalizedText, body: LocalizedText): JourneyInclusion {
  return { id, title, body };
}

describe("mapPresets", () => {
  it("provides all 5 expected presets in 0 0 600 460 viewBox", () => {
    const ids = MAP_PRESETS.map((preset) => preset.id);
    expect(ids).toEqual(["iberia", "scotland", "japan", "italy", "minimal"]);

    for (const preset of MAP_PRESETS) {
      expect(preset.viewBox).toBe("0 0 600 460");
      expect(preset.landmassPath.trim().length).toBeGreaterThan(0);
      expect(preset.defaultStopBounds.minX).toBeLessThan(preset.defaultStopBounds.maxX);
      expect(preset.defaultStopBounds.minY).toBeLessThan(preset.defaultStopBounds.maxY);
      expect(preset.ariaLabel.en.length).toBeGreaterThan(0);
      expect(preset.ariaLabel["zh-Hans"].length).toBeGreaterThan(0);
      expect(preset.ariaLabel["zh-Hant"].length).toBeGreaterThan(0);
    }
  });

  it("matches across-iberia.ts geometry for the iberia preset", () => {
    const iberia = getMapPresetById("iberia");
    expect(iberia.landmassPath).toBe(ACROSS_IBERIA_JOURNEY.map.landmassPath);
    expect(iberia.islandPaths).toEqual(ACROSS_IBERIA_JOURNEY.map.islandPaths);
    expect(iberia.borderPaths).toEqual(ACROSS_IBERIA_JOURNEY.map.borderPaths);
    expect(iberia.coordinateLabels).toEqual(ACROSS_IBERIA_JOURNEY.map.coordinateLabels);
    expect(detectMapPresetId(ACROSS_IBERIA_JOURNEY.map)).toBe("iberia");
  });

  it("detects each preset by trimmed landmassPath and falls back to custom", () => {
    const presetIds: readonly MapPresetId[] = ["iberia", "scotland", "japan", "italy", "minimal"];

    for (const id of presetIds) {
      const preset = getMapPresetById(id);
      const config: JourneyMapConfig = {
        ...ACROSS_IBERIA_JOURNEY.map,
        landmassPath: `  ${preset.landmassPath}  `,
      };
      expect(detectMapPresetId(config)).toBe(id);
    }

    const customConfig: JourneyMapConfig = {
      ...ACROSS_IBERIA_JOURNEY.map,
      landmassPath: "M 50 50 L 550 50 L 550 400 Z",
    };
    expect(detectMapPresetId(customConfig)).toBe("custom");
  });

  it("applies preset geometry while preserving stops, routeCurvePath, and routeLength", () => {
    const japan = getMapPresetById("japan");
    const updated = applyMapPresetToConfig(ACROSS_IBERIA_JOURNEY.map, japan);

    expect(updated.landmassPath).toBe(japan.landmassPath);
    expect(updated.islandPaths).toEqual(japan.islandPaths);
    expect(updated.borderPaths).toEqual(japan.borderPaths);
    expect(updated.coordinateLabels).toEqual(japan.coordinateLabels);
    expect(updated.ariaLabel).toEqual(japan.ariaLabel);

    expect(updated.stops).toEqual(ACROSS_IBERIA_JOURNEY.map.stops);
    expect(updated.routeCurvePath).toBe(ACROSS_IBERIA_JOURNEY.map.routeCurvePath);
    expect(updated.routeLength).toBe(ACROSS_IBERIA_JOURNEY.map.routeLength);
    expect(updated.stops).not.toBe(ACROSS_IBERIA_JOURNEY.map.stops);
  });
});

describe("slugify and ensureUniqueId", () => {
  it("normalizes accents, umlauts, symbols, and whitespace to kebab-case", () => {
    expect(slugify("München & Zürich!")).toBe("munchen-zurich");
    expect(slugify("São Paulo — Café Crème")).toBe("sao-paulo-cafe-creme");
    expect(slugify("  ---Lisbon & Sintra---  ")).toBe("lisbon-sintra");
    expect(slugify("St. Andrews (Old Course) 18th")).toBe("st-andrews-old-course-18th");
    expect(slugify("!!!")).toBe("");
    expect(slugify("东京与京都")).toBe("");
  });

  it("generates unique IDs with numeric suffixes and fallback prefix", () => {
    const existing = new Set(["lisbon", "lisbon-2", "stop"]);

    expect(ensureUniqueId("Algarve", existing, "stop")).toBe("algarve");
    expect(ensureUniqueId("Lisbon!", existing, "stop")).toBe("lisbon-3");
    expect(ensureUniqueId("东京", existing, "stop")).toBe("stop-2");
    expect(ensureUniqueId("", new Set(), "Chapter 01")).toBe("chapter-01");
  });
});

describe("clampMapPoint", () => {
  it("rounds coordinates and clamps them inside the padded map bounds", () => {
    expect(clampMapPoint(120.4, 240.6)).toEqual({ x: 120, y: 241 });
    expect(clampMapPoint(-10, 0)).toEqual({ x: MAP_PADDING, y: MAP_PADDING });
    expect(clampMapPoint(999, 888)).toEqual({
      x: MAP_VIEWBOX_WIDTH - MAP_PADDING,
      y: MAP_VIEWBOX_HEIGHT - MAP_PADDING,
    });
    expect(clampMapPoint(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({
      x: MAP_VIEWBOX_WIDTH / 2,
      y: MAP_VIEWBOX_HEIGHT / 2,
    });
  });
});

describe("label placement helpers", () => {
  it("round-trips all four canonical label placements", () => {
    const placements: readonly LabelPlacement[] = ["top", "bottom", "left", "right"];

    for (const placement of placements) {
      const computed = computeLabelPlacement(250, 200, placement);
      const stop: JourneyMapStop = {
        stopId: "test",
        x: 250,
        y: 200,
        ...computed,
        progress: 50,
      };
      expect(detectLabelPlacement(stop)).toBe(placement);
    }
  });

  it("infers intuitive placements for hand-authored Iberian stops", () => {
    const { stops } = ACROSS_IBERIA_JOURNEY.map;
    expect(stops.map((stop) => [stop.stopId, detectLabelPlacement(stop)])).toEqual([
      ["lisbon", "right"],
      ["algarve", "bottom"],
      ["andalusia", "bottom"],
      ["valencia", "left"],
    ]);
  });
});

describe("computeRouteCurvePath", () => {
  it("handles 0, 1, 2, and 4 stops", () => {
    expect(computeRouteCurvePath([])).toBe("");
    expect(computeRouteCurvePath([{ x: 120, y: 240 }])).toBe("M 120 240");

    const twoStopPath = computeRouteCurvePath([
      { x: 100, y: 200 },
      { x: 300, y: 200 },
    ]);
    expect(twoStopPath).toMatch(/^M 100 200 Q 200 232 300 200$/);

    const coincidentTwo = computeRouteCurvePath([
      { x: 150, y: 150 },
      { x: 150, y: 150 },
    ]);
    expect(coincidentTwo).toBe("M 150 150 Q 150 150 150 150");

    const fourStops = ACROSS_IBERIA_JOURNEY.map.stops;
    const fourStopPath = computeRouteCurvePath(fourStops);
    expect(fourStopPath.startsWith("M 104 248 C ")).toBe(true);
    const cubicSegments = fourStopPath.match(/C /g);
    expect(cubicSegments).toHaveLength(3);
    // Every stop endpoint appears in the path
    expect(fourStopPath).toContain("132 348");
    expect(fourStopPath).toContain("256 380");
    expect(fourStopPath.endsWith("446 254")).toBe(true);
  });
});

describe("computeStopProgresses", () => {
  it("computes normalized cumulative Euclidean progress for 0, 1, 2, and 4 stops", () => {
    expect(computeStopProgresses([])).toEqual([]);
    expect(computeStopProgresses([{ x: 100, y: 100 }])).toEqual([100]);
    expect(
      computeStopProgresses([
        { x: 100, y: 100 },
        { x: 400, y: 100 },
      ]),
    ).toEqual([0, 100]);

    // Equal horizontal segments -> exact 0, 33, 67, 100
    expect(
      computeStopProgresses([
        { x: 100, y: 200 },
        { x: 200, y: 200 },
        { x: 300, y: 200 },
        { x: 400, y: 200 },
      ]),
    ).toEqual([0, 33, 67, 100]);

    // Coincident stops fall back to uniform spacing without NaN
    expect(
      computeStopProgresses([
        { x: 200, y: 200 },
        { x: 200, y: 200 },
        { x: 200, y: 200 },
      ]),
    ).toEqual([0, 50, 100]);
  });
});

describe("suggestNextStopPosition", () => {
  it("places initial and subsequent stops inside preset bounds with good separation", () => {
    const scotland = getMapPresetById("scotland");
    const first = suggestNextStopPosition([], scotland);

    expect(first.x).toBeGreaterThanOrEqual(scotland.defaultStopBounds.minX);
    expect(first.x).toBeLessThanOrEqual(scotland.defaultStopBounds.maxX);
    expect(first.y).toBeGreaterThanOrEqual(scotland.defaultStopBounds.minY);
    expect(first.y).toBeLessThanOrEqual(scotland.defaultStopBounds.maxY);

    const existing: JourneyMapStop[] = [
      {
        stopId: "s1",
        x: first.x,
        y: first.y,
        ...computeLabelPlacement(first.x, first.y, first.placement),
        progress: 100,
      },
    ];

    const second = suggestNextStopPosition(existing, scotland);
    const distance = Math.hypot(second.x - first.x, second.y - first.y);
    expect(distance).toBeGreaterThan(60);
  });
});

describe("syncMapConfigWithStops", () => {
  it("preserves existing coordinates, drops removed stops, adds new ones, and reorders cleanly", () => {
    const [lisbon, , , valencia] = ACROSS_IBERIA_JOURNEY.stops;
    assert(lisbon && valencia, "The journey has four stops.");
    const newStop = makeStop("madrid", "Madrid");

    // Reorder: valencia -> lisbon -> newStop (dropping algarve and andalusia)
    const synced = syncMapConfigWithStops([valencia, lisbon, newStop], ACROSS_IBERIA_JOURNEY.map);

    expect(synced.stops.map((s) => s.stopId)).toEqual(["valencia", "lisbon", "madrid"]);
    // Preserved coordinates & label offsets for existing stops
    expect(synced.stops[0]?.x).toBe(446);
    expect(synced.stops[0]?.y).toBe(254);
    expect(synced.stops[0]?.labelX).toBe(428);
    expect(synced.stops[1]?.x).toBe(104);
    expect(synced.stops[1]?.y).toBe(248);

    // Progresses recomputed 0..100
    expect(synced.stops[0]?.progress).toBe(0);
    expect(synced.stops[2]?.progress).toBe(100);
    expect(synced.stops[1]?.progress).toBeGreaterThan(0);
    expect(synced.stops[1]?.progress).toBeLessThan(100);

    // Route curve and length updated
    expect(synced.routeLength).toBe(100);
    expect(synced.routeCurvePath).toBe(computeRouteCurvePath(synced.stops));
    expect(synced.routeCurvePath.startsWith("M 446 254 C ")).toBe(true);
  });

  it("handles syncing to 0 stops", () => {
    const synced = syncMapConfigWithStops([], ACROSS_IBERIA_JOURNEY.map);
    expect(synced.stops).toEqual([]);
    expect(synced.routeCurvePath).toBe("");
    expect(synced.routeLength).toBe(100);
  });
});

describe("computeLocaleCompleteness", () => {
  it("calculates filled counts, percentages, and hasTitle per locale", () => {
    const completeness = computeLocaleCompleteness({
      localizedFields: {
        title: makeText("Across Iberia", "漫游伊比利亚", "   "),
        subtitle: makeText("Four chapters", "", "四段風景"),
      },
      stops: [
        {
          id: "s1",
          number: makeText("01", "01", "01"),
          region: makeText("Portugal", "", ""),
          title: makeText("Lisbon", "里斯本", ""),
          summary: makeText("Summary", "", ""),
          golf: makeText("Golf", "", ""),
          culture: makeText("Culture", "", ""),
          stay: makeText("Stay", "", ""),
        },
      ],
      inclusions: [
        makeInclusion("inc-1", makeText("Golf Access", "球会预订", ""), makeText("Body", "", "")),
      ],
    });

    // Total slots: 2 localizedFields + 7 stop fields + 2 inclusion fields = 11
    expect(completeness.en).toEqual({
      filled: 11,
      total: 11,
      percent: 100,
      hasTitle: true,
    });

    expect(completeness["zh-Hans"]).toEqual({
      filled: 4,
      total: 11,
      percent: 36,
      hasTitle: true,
    });

    expect(completeness["zh-Hant"]).toEqual({
      filled: 2,
      total: 11,
      percent: 18,
      hasTitle: false,
    });
  });

  it("handles empty inputs gracefully", () => {
    const completeness = computeLocaleCompleteness({
      localizedFields: {},
      stops: [],
      inclusions: [],
    });

    expect(completeness.en).toEqual({ filled: 0, total: 0, percent: 100, hasTitle: false });
    expect(completeness["zh-Hans"]).toEqual({
      filled: 0,
      total: 0,
      percent: 100,
      hasTitle: false,
    });
    expect(completeness["zh-Hant"]).toEqual({
      filled: 0,
      total: 0,
      percent: 100,
      hasTitle: false,
    });
  });
});
