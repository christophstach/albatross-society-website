import { and, asc, eq, ne } from "drizzle-orm";
import {
  JOURNEYS,
  getJourneyBySlug,
  getPublishedJourneySlugs,
  type Journey,
  type JourneyInclusion,
  type JourneyMapConfig,
  type JourneyMapStop,
  type JourneyStatus,
  type JourneyStop,
  type LocalizedText,
} from "../content/journeys/index.ts";
import type { JourneyMapCoordinateLabel, MediaImage } from "../content/journeys/types.ts";
import { isSafeImageUrl } from "../content/media.ts";
import type { AppDb } from "../db/client.ts";
import { journeys, type JourneyRow } from "../db/schema.ts";
import { ensureSeededJourneys } from "../db/seed.ts";
import { isValidMediaKey } from "./media.ts";

export interface JourneyRecord extends Journey {
  readonly id: string;
  readonly sortOrder: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface JourneyInput extends Journey {
  readonly sortOrder: number;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MIN_SLUG_LENGTH = 2;
const MAX_SLUG_LENGTH = 80;
const VALID_STATUSES: ReadonlySet<string> = new Set<JourneyStatus>([
  "draft",
  "published",
  "coming-soon",
]);
const VALID_LABEL_ANCHORS: ReadonlySet<string> = new Set(["start", "middle", "end"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toIsoString(value: Date | number | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return new Date(value).toISOString();
}

function validateLocalizedText(
  raw: unknown,
  fieldName: string,
  requireNonEmpty = false,
): ValidationResult<LocalizedText> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: `${fieldName} must be an object with en, zh-Hans, and zh-Hant.` };
  }

  const en = raw.en;
  const zhHans = raw["zh-Hans"];
  const zhHant = raw["zh-Hant"];

  if (typeof en !== "string" || typeof zhHans !== "string" || typeof zhHant !== "string") {
    return {
      ok: false,
      error: `${fieldName} must contain string values for en, zh-Hans, and zh-Hant.`,
    };
  }

  const trimmedEn = en.trim();
  const trimmedZhHans = zhHans.trim();
  const trimmedZhHant = zhHant.trim();

  if (
    requireNonEmpty &&
    (trimmedEn.length === 0 || trimmedZhHans.length === 0 || trimmedZhHant.length === 0)
  ) {
    return {
      ok: false,
      error: `${fieldName} must be non-empty in en, zh-Hans, and zh-Hant.`,
    };
  }

  return {
    ok: true,
    data: {
      en: trimmedEn,
      "zh-Hans": trimmedZhHans,
      "zh-Hant": trimmedZhHant,
    },
  };
}

function validateStringArray(raw: unknown, fieldName: string): ValidationResult<readonly string[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: `${fieldName} must be an array of strings.` };
  }

  const items: string[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (typeof entry !== "string") {
      return { ok: false, error: `${fieldName}[${i}] must be a string.` };
    }
    items.push(entry.trim());
  }

  return { ok: true, data: items };
}

function validateOptionalMediaImage(
  raw: unknown,
  fieldName: string,
): ValidationResult<MediaImage | undefined> {
  if (raw === undefined || raw === null) {
    return { ok: true, data: undefined };
  }

  if (!isPlainObject(raw)) {
    return { ok: false, error: `${fieldName} must be an object.` };
  }

  if (typeof raw.url !== "string" || !isSafeImageUrl(raw.url)) {
    return {
      ok: false,
      error: `${fieldName}.url must be a valid relative /images/ or /api/media/ path, or an https:// URL.`,
    };
  }

  let key: string | undefined;
  if (raw.key !== undefined && raw.key !== null) {
    if (typeof raw.key !== "string") {
      return { ok: false, error: `${fieldName}.key must be a string.` };
    }
    const trimmedKey = raw.key.trim();
    if (trimmedKey.length > 0) {
      if (!isValidMediaKey(trimmedKey)) {
        return { ok: false, error: `${fieldName}.key is not a valid media key.` };
      }
      key = trimmedKey;
    }
  }

  let alt: LocalizedText | undefined;
  if (raw.alt !== undefined && raw.alt !== null) {
    const validatedAlt = validateLocalizedText(raw.alt, `${fieldName}.alt`);
    if (!validatedAlt.ok) {
      return validatedAlt;
    }
    if (
      validatedAlt.data.en.length > 0 ||
      validatedAlt.data["zh-Hans"].length > 0 ||
      validatedAlt.data["zh-Hant"].length > 0
    ) {
      alt = validatedAlt.data;
    }
  }

  let srcSet: string | undefined;
  if (raw.srcSet !== undefined && raw.srcSet !== null) {
    if (typeof raw.srcSet !== "string") {
      return { ok: false, error: `${fieldName}.srcSet must be a string.` };
    }
    const trimmedSrcSet = raw.srcSet.trim();
    if (trimmedSrcSet.length > 0) {
      srcSet = trimmedSrcSet;
    }
  }

  return {
    ok: true,
    data: {
      url: raw.url.trim(),
      ...(key ? { key } : {}),
      ...(alt ? { alt } : {}),
      ...(srcSet ? { srcSet } : {}),
    },
  };
}

function validateStops(raw: unknown): ValidationResult<readonly JourneyStop[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "stops must be an array." };
  }

  const stops: JourneyStop[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isPlainObject(item)) {
      return { ok: false, error: `stops[${i}] must be an object.` };
    }

    if (typeof item.id !== "string" || item.id.trim().length === 0) {
      return { ok: false, error: `stops[${i}].id must be a non-empty string.` };
    }

    const number = validateLocalizedText(item.number, `stops[${i}].number`);
    if (!number.ok) return number;
    const region = validateLocalizedText(item.region, `stops[${i}].region`);
    if (!region.ok) return region;
    const title = validateLocalizedText(item.title, `stops[${i}].title`);
    if (!title.ok) return title;
    const summary = validateLocalizedText(item.summary, `stops[${i}].summary`);
    if (!summary.ok) return summary;
    const golf = validateLocalizedText(item.golf, `stops[${i}].golf`);
    if (!golf.ok) return golf;
    const culture = validateLocalizedText(item.culture, `stops[${i}].culture`);
    if (!culture.ok) return culture;
    const stay = validateLocalizedText(item.stay, `stops[${i}].stay`);
    if (!stay.ok) return stay;
    const image = validateOptionalMediaImage(item.image, `stops[${i}].image`);
    if (!image.ok) return image;

    stops.push({
      id: item.id.trim(),
      number: number.data,
      region: region.data,
      title: title.data,
      summary: summary.data,
      golf: golf.data,
      culture: culture.data,
      stay: stay.data,
      ...(image.data ? { image: image.data } : {}),
    });
  }

  return { ok: true, data: stops };
}

function validateInclusions(raw: unknown): ValidationResult<readonly JourneyInclusion[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "inclusions must be an array." };
  }

  const inclusions: JourneyInclusion[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isPlainObject(item)) {
      return { ok: false, error: `inclusions[${i}] must be an object.` };
    }

    if (typeof item.id !== "string" || item.id.trim().length === 0) {
      return { ok: false, error: `inclusions[${i}].id must be a non-empty string.` };
    }

    const title = validateLocalizedText(item.title, `inclusions[${i}].title`);
    if (!title.ok) return title;
    const body = validateLocalizedText(item.body, `inclusions[${i}].body`);
    if (!body.ok) return body;

    inclusions.push({
      id: item.id.trim(),
      title: title.data,
      body: body.data,
    });
  }

  return { ok: true, data: inclusions };
}

function validateCoordinateLabels(
  raw: unknown,
): ValidationResult<readonly JourneyMapCoordinateLabel[] | undefined> {
  if (raw === undefined) {
    return { ok: true, data: undefined };
  }
  if (!Array.isArray(raw)) {
    return { ok: false, error: "map.coordinateLabels must be an array." };
  }

  const labels: JourneyMapCoordinateLabel[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isPlainObject(item)) {
      return { ok: false, error: `map.coordinateLabels[${i}] must be an object.` };
    }
    if (typeof item.x !== "number" || !Number.isFinite(item.x)) {
      return { ok: false, error: `map.coordinateLabels[${i}].x must be a finite number.` };
    }
    if (typeof item.y !== "number" || !Number.isFinite(item.y)) {
      return { ok: false, error: `map.coordinateLabels[${i}].y must be a finite number.` };
    }
    if (typeof item.text !== "string") {
      return { ok: false, error: `map.coordinateLabels[${i}].text must be a string.` };
    }
    if (item.anchor !== undefined) {
      if (typeof item.anchor !== "string" || !VALID_LABEL_ANCHORS.has(item.anchor)) {
        return {
          ok: false,
          error: `map.coordinateLabels[${i}].anchor must be "start", "middle", or "end".`,
        };
      }
      labels.push({
        x: item.x,
        y: item.y,
        text: item.text,
        anchor: item.anchor as "start" | "middle" | "end",
      });
    } else {
      labels.push({
        x: item.x,
        y: item.y,
        text: item.text,
      });
    }
  }

  return { ok: true, data: labels };
}

function validateMapStops(raw: unknown): ValidationResult<readonly JourneyMapStop[]> {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "map.stops must be an array." };
  }

  const stops: JourneyMapStop[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!isPlainObject(item)) {
      return { ok: false, error: `map.stops[${i}] must be an object.` };
    }
    if (typeof item.stopId !== "string" || item.stopId.trim().length === 0) {
      return { ok: false, error: `map.stops[${i}].stopId must be a non-empty string.` };
    }
    if (typeof item.x !== "number" || !Number.isFinite(item.x)) {
      return { ok: false, error: `map.stops[${i}].x must be a finite number.` };
    }
    if (typeof item.y !== "number" || !Number.isFinite(item.y)) {
      return { ok: false, error: `map.stops[${i}].y must be a finite number.` };
    }
    if (typeof item.labelX !== "number" || !Number.isFinite(item.labelX)) {
      return { ok: false, error: `map.stops[${i}].labelX must be a finite number.` };
    }
    if (typeof item.labelY !== "number" || !Number.isFinite(item.labelY)) {
      return { ok: false, error: `map.stops[${i}].labelY must be a finite number.` };
    }
    if (typeof item.labelAnchor !== "string" || !VALID_LABEL_ANCHORS.has(item.labelAnchor)) {
      return {
        ok: false,
        error: `map.stops[${i}].labelAnchor must be "start", "middle", or "end".`,
      };
    }
    if (typeof item.progress !== "number" || !Number.isFinite(item.progress)) {
      return { ok: false, error: `map.stops[${i}].progress must be a finite number.` };
    }

    stops.push({
      stopId: item.stopId.trim(),
      x: item.x,
      y: item.y,
      labelX: item.labelX,
      labelY: item.labelY,
      labelAnchor: item.labelAnchor as "start" | "middle" | "end",
      progress: item.progress,
    });
  }

  return { ok: true, data: stops };
}

function validateMap(raw: unknown): ValidationResult<JourneyMapConfig> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "map must be an object." };
  }

  if (typeof raw.viewBox !== "string" || raw.viewBox.trim().length === 0) {
    return { ok: false, error: "map.viewBox must be a non-empty string." };
  }
  if (typeof raw.landmassPath !== "string") {
    return { ok: false, error: "map.landmassPath must be a string." };
  }
  if (typeof raw.routeCurvePath !== "string") {
    return { ok: false, error: "map.routeCurvePath must be a string." };
  }
  if (
    typeof raw.routeLength !== "number" ||
    !Number.isFinite(raw.routeLength) ||
    raw.routeLength < 0
  ) {
    return { ok: false, error: "map.routeLength must be a non-negative finite number." };
  }

  const borderPaths = validateStringArray(raw.borderPaths, "map.borderPaths");
  if (!borderPaths.ok) return borderPaths;

  let islandPaths: readonly string[] | undefined;
  if (raw.islandPaths !== undefined) {
    const validatedIslands = validateStringArray(raw.islandPaths, "map.islandPaths");
    if (!validatedIslands.ok) return validatedIslands;
    islandPaths = validatedIslands.data;
  }

  const coordinateLabels = validateCoordinateLabels(raw.coordinateLabels);
  if (!coordinateLabels.ok) return coordinateLabels;

  const stops = validateMapStops(raw.stops);
  if (!stops.ok) return stops;

  const ariaLabel = validateLocalizedText(raw.ariaLabel, "map.ariaLabel");
  if (!ariaLabel.ok) return ariaLabel;

  return {
    ok: true,
    data: {
      viewBox: raw.viewBox.trim(),
      landmassPath: raw.landmassPath.trim(),
      ...(islandPaths !== undefined ? { islandPaths } : {}),
      borderPaths: borderPaths.data,
      ...(coordinateLabels.data !== undefined ? { coordinateLabels: coordinateLabels.data } : {}),
      routeCurvePath: raw.routeCurvePath.trim(),
      routeLength: raw.routeLength,
      stops: stops.data,
      ariaLabel: ariaLabel.data,
    },
  };
}

export function validateJourneyInput(raw: unknown): ValidationResult<JourneyInput> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Journey payload must be a JSON object." };
  }

  if (typeof raw.slug !== "string") {
    return { ok: false, error: "slug must be a string." };
  }
  const slug = raw.slug.trim();
  if (slug.length < MIN_SLUG_LENGTH || slug.length > MAX_SLUG_LENGTH || !SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      error:
        "slug must be 2–80 characters of lowercase alphanumeric segments separated by hyphens.",
    };
  }

  if (typeof raw.status !== "string" || !VALID_STATUSES.has(raw.status)) {
    return { ok: false, error: 'status must be "draft", "published", or "coming-soon".' };
  }
  const status = raw.status as JourneyStatus;

  if (typeof raw.featured !== "boolean") {
    return { ok: false, error: "featured must be a boolean." };
  }

  if (
    typeof raw.sortOrder !== "number" ||
    !Number.isFinite(raw.sortOrder) ||
    !Number.isInteger(raw.sortOrder)
  ) {
    return { ok: false, error: "sortOrder must be a finite integer." };
  }

  const region = validateLocalizedText(raw.region, "region");
  if (!region.ok) return region;
  const duration = validateLocalizedText(raw.duration, "duration");
  if (!duration.ok) return duration;
  const season = validateLocalizedText(raw.season, "season");
  if (!season.ok) return season;
  const groupSize = validateLocalizedText(raw.groupSize, "groupSize");
  if (!groupSize.ok) return groupSize;
  const eyebrow = validateLocalizedText(raw.eyebrow, "eyebrow");
  if (!eyebrow.ok) return eyebrow;
  const requireAllTitleLocales = status !== "draft";
  const title = validateLocalizedText(raw.title, "title", requireAllTitleLocales);
  if (!title.ok) return title;
  if (
    status === "draft" &&
    title.data.en.length === 0 &&
    title.data["zh-Hans"].length === 0 &&
    title.data["zh-Hant"].length === 0
  ) {
    return {
      ok: false,
      error: "title must be non-empty in at least one locale (en, zh-Hans, or zh-Hant).",
    };
  }
  const subtitle = validateLocalizedText(raw.subtitle, "subtitle");
  if (!subtitle.ok) return subtitle;
  const summary = validateLocalizedText(raw.summary, "summary");
  if (!summary.ok) return summary;
  const mapEyebrow = validateLocalizedText(raw.mapEyebrow, "mapEyebrow");
  if (!mapEyebrow.ok) return mapEyebrow;
  const mapHeading = validateLocalizedText(raw.mapHeading, "mapHeading");
  if (!mapHeading.ok) return mapHeading;
  const mapIntro = validateLocalizedText(raw.mapIntro, "mapIntro");
  if (!mapIntro.ok) return mapIntro;
  const metaTitle = validateLocalizedText(raw.metaTitle, "metaTitle");
  if (!metaTitle.ok) return metaTitle;
  const metaDescription = validateLocalizedText(raw.metaDescription, "metaDescription");
  if (!metaDescription.ok) return metaDescription;

  const touristTypes = validateStringArray(raw.touristTypes, "touristTypes");
  if (!touristTypes.ok) return touristTypes;

  const stops = validateStops(raw.stops);
  if (!stops.ok) return stops;

  const inclusions = validateInclusions(raw.inclusions);
  if (!inclusions.ok) return inclusions;

  const map = validateMap(raw.map);
  if (!map.ok) return map;

  const coverImage = validateOptionalMediaImage(raw.coverImage, "coverImage");
  if (!coverImage.ok) return coverImage;

  return {
    ok: true,
    data: {
      slug,
      status,
      featured: raw.featured,
      sortOrder: raw.sortOrder,
      region: region.data,
      duration: duration.data,
      season: season.data,
      groupSize: groupSize.data,
      eyebrow: eyebrow.data,
      title: title.data,
      subtitle: subtitle.data,
      summary: summary.data,
      mapEyebrow: mapEyebrow.data,
      mapHeading: mapHeading.data,
      mapIntro: mapIntro.data,
      metaTitle: metaTitle.data,
      metaDescription: metaDescription.data,
      touristTypes: touristTypes.data,
      stops: stops.data,
      inclusions: inclusions.data,
      map: map.data,
      ...(coverImage.data ? { coverImage: coverImage.data } : {}),
    },
  };
}

function rowToJourney(row: JourneyRow): Journey {
  return {
    slug: row.slug,
    status: row.status,
    featured: row.featured,
    region: row.region,
    duration: row.duration,
    season: row.season,
    groupSize: row.groupSize,
    eyebrow: row.eyebrow,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    mapEyebrow: row.mapEyebrow,
    mapHeading: row.mapHeading,
    mapIntro: row.mapIntro,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    touristTypes: row.touristTypes,
    stops: row.stops,
    inclusions: row.inclusions,
    map: row.map,
    ...(row.coverImage ? { coverImage: row.coverImage } : {}),
  };
}

function rowToJourneyRecord(row: JourneyRow): JourneyRecord {
  return {
    ...rowToJourney(row),
    id: row.id,
    sortOrder: row.sortOrder,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

export async function listPublicJourneys(db?: AppDb): Promise<readonly Journey[]> {
  if (!db) {
    return JOURNEYS;
  }

  await ensureSeededJourneys(db);
  const rows = await db
    .select()
    .from(journeys)
    .where(ne(journeys.status, "draft"))
    .orderBy(asc(journeys.sortOrder), asc(journeys.createdAt));

  return rows.map(rowToJourney);
}

export async function getPublicJourneyBySlug(
  slug: string,
  db?: AppDb,
): Promise<Journey | undefined> {
  if (!db) {
    return getJourneyBySlug(slug);
  }

  await ensureSeededJourneys(db);
  const [row] = await db
    .select()
    .from(journeys)
    .where(and(eq(journeys.slug, slug), ne(journeys.status, "draft")))
    .limit(1);

  return row ? rowToJourney(row) : undefined;
}

export async function listPublishedJourneySlugsFromDb(db?: AppDb): Promise<readonly string[]> {
  if (!db) {
    return getPublishedJourneySlugs();
  }

  await ensureSeededJourneys(db);
  const rows = await db
    .select({ slug: journeys.slug })
    .from(journeys)
    .where(eq(journeys.status, "published"))
    .orderBy(asc(journeys.sortOrder), asc(journeys.createdAt));

  return rows.map((row) => row.slug);
}

export async function listAllJourneys(db: AppDb): Promise<readonly JourneyRecord[]> {
  await ensureSeededJourneys(db);
  const rows = await db
    .select()
    .from(journeys)
    .orderBy(asc(journeys.sortOrder), asc(journeys.createdAt));

  return rows.map(rowToJourneyRecord);
}

export async function getJourneyRecordBySlug(
  db: AppDb,
  slug: string,
): Promise<JourneyRecord | undefined> {
  await ensureSeededJourneys(db);
  const [row] = await db.select().from(journeys).where(eq(journeys.slug, slug)).limit(1);
  return row ? rowToJourneyRecord(row) : undefined;
}

export async function createJourney(db: AppDb, input: JourneyInput): Promise<JourneyRecord> {
  const now = new Date();
  const id = crypto.randomUUID();

  const [inserted] = await db
    .insert(journeys)
    .values({
      id,
      slug: input.slug,
      status: input.status,
      featured: input.featured,
      sortOrder: input.sortOrder,
      region: input.region,
      duration: input.duration,
      season: input.season,
      groupSize: input.groupSize,
      eyebrow: input.eyebrow,
      title: input.title,
      subtitle: input.subtitle,
      summary: input.summary,
      mapEyebrow: input.mapEyebrow,
      mapHeading: input.mapHeading,
      mapIntro: input.mapIntro,
      metaTitle: input.metaTitle,
      metaDescription: input.metaDescription,
      touristTypes: input.touristTypes,
      stops: input.stops,
      inclusions: input.inclusions,
      map: input.map,
      coverImage: input.coverImage ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (inserted) {
    return rowToJourneyRecord(inserted);
  }

  const timestamp = now.toISOString();
  return {
    ...input,
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export async function updateJourney(
  db: AppDb,
  slug: string,
  input: JourneyInput,
): Promise<JourneyRecord | undefined> {
  const now = new Date();

  const [updated] = await db
    .update(journeys)
    .set({
      slug: input.slug,
      status: input.status,
      featured: input.featured,
      sortOrder: input.sortOrder,
      region: input.region,
      duration: input.duration,
      season: input.season,
      groupSize: input.groupSize,
      eyebrow: input.eyebrow,
      title: input.title,
      subtitle: input.subtitle,
      summary: input.summary,
      mapEyebrow: input.mapEyebrow,
      mapHeading: input.mapHeading,
      mapIntro: input.mapIntro,
      metaTitle: input.metaTitle,
      metaDescription: input.metaDescription,
      touristTypes: input.touristTypes,
      stops: input.stops,
      inclusions: input.inclusions,
      map: input.map,
      coverImage: input.coverImage ?? null,
      updatedAt: now,
    })
    .where(eq(journeys.slug, slug))
    .returning();

  return updated ? rowToJourneyRecord(updated) : undefined;
}

export async function deleteJourney(db: AppDb, slug: string): Promise<boolean> {
  const deleted = await db
    .delete(journeys)
    .where(eq(journeys.slug, slug))
    .returning({ id: journeys.id });

  return deleted.length > 0;
}
