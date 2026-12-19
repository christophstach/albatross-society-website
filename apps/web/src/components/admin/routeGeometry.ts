import type {
  JourneyInclusion,
  JourneyMapConfig,
  JourneyMapStop,
  JourneyStop,
  LocalizedText,
} from "../../content/journeys/types";
import { SUPPORTED_LOCALES, type Locale } from "../../i18n";
import { detectMapPresetId, getMapPresetById, type MapPreset } from "./mapPresets";

export type LabelPlacement = "top" | "bottom" | "left" | "right";

export const MAP_VIEWBOX_WIDTH = 600;
export const MAP_VIEWBOX_HEIGHT = 460;
export const MAP_PADDING = 36;

export interface LocaleCompleteness {
  readonly filled: number;
  readonly total: number;
  readonly percent: number;
  readonly hasTitle: boolean;
}

const LABEL_OFFSETS: Readonly<
  Record<
    LabelPlacement,
    { readonly dx: number; readonly dy: number; readonly anchor: "start" | "middle" | "end" }
  >
> = {
  top: { dx: 0, dy: -20, anchor: "middle" },
  bottom: { dx: 0, dy: 28, anchor: "middle" },
  left: { dx: -18, dy: 4, anchor: "end" },
  right: { dx: 18, dy: 4, anchor: "start" },
};

const LABEL_PLACEMENTS: readonly LabelPlacement[] = ["top", "bottom", "left", "right"];

function formatCoord(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/g, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "");
}

export function ensureUniqueId(
  base: string,
  existingIds: ReadonlySet<string>,
  fallbackPrefix: string,
): string {
  const normalizedBase = slugify(base) || slugify(fallbackPrefix) || "item";
  if (!existingIds.has(normalizedBase)) {
    return normalizedBase;
  }

  let suffix = 2;
  while (existingIds.has(`${normalizedBase}-${suffix}`)) {
    suffix += 1;
  }
  return `${normalizedBase}-${suffix}`;
}

export function clampMapPoint(x: number, y: number): { x: number; y: number } {
  const safeX = Number.isFinite(x) ? x : MAP_VIEWBOX_WIDTH / 2;
  const safeY = Number.isFinite(y) ? y : MAP_VIEWBOX_HEIGHT / 2;

  return {
    x: Math.min(MAP_VIEWBOX_WIDTH - MAP_PADDING, Math.max(MAP_PADDING, Math.round(safeX))),
    y: Math.min(MAP_VIEWBOX_HEIGHT - MAP_PADDING, Math.max(MAP_PADDING, Math.round(safeY))),
  };
}

export function computeLabelPlacement(
  x: number,
  y: number,
  placement: LabelPlacement,
): { labelX: number; labelY: number; labelAnchor: "start" | "middle" | "end" } {
  const offset = LABEL_OFFSETS[placement];
  return {
    labelX: x + offset.dx,
    labelY: y + offset.dy,
    labelAnchor: offset.anchor,
  };
}

export function detectLabelPlacement(stop: JourneyMapStop): LabelPlacement {
  const dx = stop.labelX - stop.x;
  const dy = stop.labelY - stop.y;

  let bestPlacement: LabelPlacement = "right";
  let bestScore = Number.POSITIVE_INFINITY;

  for (const placement of LABEL_PLACEMENTS) {
    const candidate = LABEL_OFFSETS[placement];
    const distance = Math.hypot(dx - candidate.dx, dy - candidate.dy);
    const anchorPenalty = stop.labelAnchor === candidate.anchor ? 0 : 12;
    const score = distance + anchorPenalty;

    if (score < bestScore) {
      bestScore = score;
      bestPlacement = placement;
    }
  }

  return bestPlacement;
}

export function computeRouteCurvePath(stops: readonly Pick<JourneyMapStop, "x" | "y">[]): string {
  if (stops.length === 0) {
    return "";
  }

  const first = stops[0]!;
  if (stops.length === 1) {
    return `M ${formatCoord(first.x)} ${formatCoord(first.y)}`;
  }

  if (stops.length === 2) {
    const second = stops[1]!;
    const midX = (first.x + second.x) / 2;
    const midY = (first.y + second.y) / 2;
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const distance = Math.hypot(dx, dy);

    if (distance === 0) {
      return `M ${formatCoord(first.x)} ${formatCoord(first.y)} Q ${formatCoord(midX)} ${formatCoord(midY)} ${formatCoord(second.x)} ${formatCoord(second.y)}`;
    }

    const arch = Math.min(48, distance * 0.16);
    const nx = -dy / distance;
    const ny = dx / distance;
    const ctrlX = midX + nx * arch;
    const ctrlY = midY + ny * arch;

    return `M ${formatCoord(first.x)} ${formatCoord(first.y)} Q ${formatCoord(ctrlX)} ${formatCoord(ctrlY)} ${formatCoord(second.x)} ${formatCoord(second.y)}`;
  }

  const segments: string[] = [`M ${formatCoord(first.x)} ${formatCoord(first.y)}`];
  const lastIndex = stops.length - 1;

  for (let i = 0; i < lastIndex; i += 1) {
    const p0 = stops[Math.max(0, i - 1)]!;
    const p1 = stops[i]!;
    const p2 = stops[i + 1]!;
    const p3 = stops[Math.min(lastIndex, i + 2)]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    segments.push(
      `C ${formatCoord(cp1x)} ${formatCoord(cp1y)} ${formatCoord(cp2x)} ${formatCoord(cp2y)} ${formatCoord(p2.x)} ${formatCoord(p2.y)}`,
    );
  }

  return segments.join(" ");
}

export function computeStopProgresses(
  stops: readonly Pick<JourneyMapStop, "x" | "y">[],
): readonly number[] {
  if (stops.length === 0) {
    return [];
  }

  if (stops.length === 1) {
    return [100];
  }

  const cumulativeDistances: number[] = [0];
  let totalDistance = 0;

  for (let i = 1; i < stops.length; i += 1) {
    const prev = stops[i - 1]!;
    const curr = stops[i]!;
    totalDistance += Math.hypot(curr.x - prev.x, curr.y - prev.y);
    cumulativeDistances.push(totalDistance);
  }

  if (totalDistance === 0) {
    const lastIndex = stops.length - 1;
    return stops.map((_, index) => Math.round((index / lastIndex) * 100));
  }

  return cumulativeDistances.map((distance, index) => {
    if (index === 0) {
      return 0;
    }
    if (index === stops.length - 1) {
      return 100;
    }
    return Math.round((distance / totalDistance) * 100);
  });
}

function chooseDefaultPlacement(
  x: number,
  y: number,
  bounds: MapPreset["defaultStopBounds"],
): LabelPlacement {
  const midX = (bounds.minX + bounds.maxX) / 2;
  const midY = (bounds.minY + bounds.maxY) / 2;
  const height = bounds.maxY - bounds.minY;

  if (y < midY - height * 0.2) {
    return "bottom";
  }
  if (y > midY + height * 0.2) {
    return "top";
  }
  return x > midX ? "left" : "right";
}

export function suggestNextStopPosition(
  existingStops: readonly JourneyMapStop[],
  preset: MapPreset,
): { x: number; y: number; placement: LabelPlacement } {
  const bounds = preset.defaultStopBounds;
  const width = Math.max(1, bounds.maxX - bounds.minX);
  const height = Math.max(1, bounds.maxY - bounds.minY);

  if (existingStops.length === 0) {
    const initial = clampMapPoint(bounds.minX + width * 0.2, bounds.minY + height * 0.45);
    return {
      x: initial.x,
      y: initial.y,
      placement: chooseDefaultPlacement(initial.x, initial.y, bounds),
    };
  }

  // Generate a balanced grid of candidate points inside the preset's stop bounds
  // and select the candidate maximizing minimum distance to existing stops.
  const cols = 5;
  const rows = 4;
  let bestPoint = clampMapPoint(bounds.minX + width * 0.5, bounds.minY + height * 0.5);
  let bestMinDistance = -1;

  for (let row = 0; row < rows; row += 1) {
    const yRatio = 0.14 + (row / (rows - 1)) * 0.72;
    for (let col = 0; col < cols; col += 1) {
      const xRatio = 0.12 + (col / (cols - 1)) * 0.76;
      const candidate = clampMapPoint(bounds.minX + width * xRatio, bounds.minY + height * yRatio);

      let minDistance = Number.POSITIVE_INFINITY;
      for (const existing of existingStops) {
        const distance = Math.hypot(candidate.x - existing.x, candidate.y - existing.y);
        if (distance < minDistance) {
          minDistance = distance;
        }
      }

      if (minDistance > bestMinDistance) {
        bestMinDistance = minDistance;
        bestPoint = candidate;
      }
    }
  }

  return {
    x: bestPoint.x,
    y: bestPoint.y,
    placement: chooseDefaultPlacement(bestPoint.x, bestPoint.y, bounds),
  };
}

export function syncMapConfigWithStops(
  stops: readonly JourneyStop[],
  currentMap: JourneyMapConfig,
  preset?: MapPreset,
): JourneyMapConfig {
  const resolvedPreset =
    preset ??
    (() => {
      const detected = detectMapPresetId(currentMap);
      return getMapPresetById(detected === "custom" ? "minimal" : detected);
    })();

  const existingById = new Map<string, JourneyMapStop>();
  for (const mapStop of currentMap.stops) {
    existingById.set(mapStop.stopId, mapStop);
  }

  const placedStops: JourneyMapStop[] = [];

  for (const stop of stops) {
    const existing = existingById.get(stop.id);
    if (existing) {
      placedStops.push({ ...existing });
    } else {
      const suggested = suggestNextStopPosition(placedStops, resolvedPreset);
      const label = computeLabelPlacement(suggested.x, suggested.y, suggested.placement);
      placedStops.push({
        stopId: stop.id,
        x: suggested.x,
        y: suggested.y,
        labelX: label.labelX,
        labelY: label.labelY,
        labelAnchor: label.labelAnchor,
        progress: 0,
      });
    }
  }

  const progresses = computeStopProgresses(placedStops);
  const syncedStops: JourneyMapStop[] = [];
  for (let index = 0; index < placedStops.length; index += 1) {
    const mapStop = placedStops[index]!;
    syncedStops.push({
      stopId: mapStop.stopId,
      x: mapStop.x,
      y: mapStop.y,
      labelX: mapStop.labelX,
      labelY: mapStop.labelY,
      labelAnchor: mapStop.labelAnchor,
      progress: progresses[index] ?? 0,
    });
  }

  return {
    ...currentMap,
    stops: syncedStops,
    routeCurvePath: computeRouteCurvePath(syncedStops),
    routeLength: 100,
  };
}

export function computeLocaleCompleteness(data: {
  localizedFields: Record<string, LocalizedText>;
  stops: readonly JourneyStop[];
  inclusions: readonly JourneyInclusion[];
}): Record<Locale, LocaleCompleteness> {
  const fieldValues = Object.values(data.localizedFields);
  const titleField = data.localizedFields.title;

  const result = {} as Record<Locale, LocaleCompleteness>;

  for (const locale of SUPPORTED_LOCALES) {
    let total = 0;
    let filled = 0;

    const countText = (text: LocalizedText): void => {
      total += 1;
      if (text[locale].trim().length > 0) {
        filled += 1;
      }
    };

    for (const field of fieldValues) {
      countText(field);
    }

    for (const stop of data.stops) {
      countText(stop.number);
      countText(stop.region);
      countText(stop.title);
      countText(stop.summary);
      countText(stop.golf);
      countText(stop.culture);
      countText(stop.stay);
    }

    for (const inclusion of data.inclusions) {
      countText(inclusion.title);
      countText(inclusion.body);
    }

    result[locale] = {
      filled,
      total,
      percent: total === 0 ? 100 : Math.round((filled / total) * 100),
      hasTitle: Boolean(titleField && titleField[locale].trim().length > 0),
    };
  }

  return result;
}
