import {
  JourneyInclusionPayloadSchema,
  JourneyMapPayloadSchema,
  JourneyPayloadSchema,
  JourneyStopPayloadSchema,
  LocalizedTextInputSchema,
  MediaImagePayloadSchema,
  TrimmedString,
  type AdminJourney,
} from "@albatross/contracts/schemas";
import { and, asc, eq, ne } from "drizzle-orm";
import { createSelectSchema } from "drizzle-orm/effect-schema";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type {
  Journey,
  JourneyInclusion,
  JourneyMapConfig,
  JourneyMapCoordinateLabel,
  JourneyMapStop,
  JourneyStop,
  LocalizedText,
  MediaImage,
} from "@albatross/contracts/schemas";
import {
  JOURNEYS,
  getJourneyBySlug,
  getPublishedJourneySlugs,
} from "@albatross/web/content/journeys";
import type { AppDb } from "../db/client.ts";
import { journeys } from "../db/schema.ts";
import { ensureSeededJourneys } from "../db/seed.ts";
import {
  NotFoundError,
  StorageUnavailableError,
  ValidationError,
  validationErrorFromSchema,
} from "./errors.ts";
import { recordColumns, recordDecoder, repositoryEffect, StoredDateSchema } from "./records.ts";

export type JourneyRecord = AdminJourney;

export interface JourneyInput extends Journey {
  readonly sortOrder: number;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

const StoredText = Schema.fromJsonString(LocalizedTextInputSchema);

export const JourneyRecordSchema = createSelectSchema(journeys, {
  region: StoredText,
  duration: StoredText,
  season: StoredText,
  groupSize: StoredText,
  eyebrow: StoredText,
  title: StoredText,
  subtitle: StoredText,
  summary: StoredText,
  mapEyebrow: StoredText,
  mapHeading: StoredText,
  mapIntro: StoredText,
  metaTitle: StoredText,
  metaDescription: StoredText,
  touristTypes: Schema.fromJsonString(Schema.Array(TrimmedString)),
  stops: Schema.fromJsonString(Schema.Array(JourneyStopPayloadSchema)),
  inclusions: Schema.fromJsonString(Schema.Array(JourneyInclusionPayloadSchema)),
  map: Schema.fromJsonString(JourneyMapPayloadSchema),
  coverImage: Schema.NullOr(Schema.fromJsonString(Schema.NullOr(MediaImagePayloadSchema))),
  createdAt: StoredDateSchema,
  updatedAt: StoredDateSchema,
});

type JourneyRow = typeof JourneyRecordSchema.Type;

const journeyColumns = recordColumns(journeys);
const decodeJourneyRow = recordDecoder(journeys, "id", JourneyRecordSchema);

function normalizeMediaImage(
  raw: Schema.Schema.Type<typeof MediaImagePayloadSchema> | null | undefined,
): MediaImage | undefined {
  if (!raw) {
    return undefined;
  }
  const key = raw.key && raw.key.length > 0 ? raw.key : undefined;
  const alt: LocalizedText | undefined =
    raw.alt &&
    (raw.alt.en.length > 0 || raw.alt["zh-Hans"].length > 0 || raw.alt["zh-Hant"].length > 0)
      ? raw.alt
      : undefined;
  const srcSet = raw.srcSet && raw.srcSet.length > 0 ? raw.srcSet : undefined;

  return {
    url: raw.url,
    ...(key ? { key } : {}),
    ...(alt ? { alt } : {}),
    ...(srcSet ? { srcSet } : {}),
  };
}

function normalizeJourney(
  decoded: Omit<Schema.Schema.Type<typeof JourneyPayloadSchema>, "sortOrder">,
): Journey {
  const stops: readonly JourneyStop[] = decoded.stops.map((stop) => {
    const image = normalizeMediaImage(stop.image);
    return {
      id: stop.id,
      number: stop.number,
      region: stop.region,
      title: stop.title,
      summary: stop.summary,
      golf: stop.golf,
      culture: stop.culture,
      stay: stop.stay,
      ...(image ? { image } : {}),
    };
  });

  const inclusions: readonly JourneyInclusion[] = decoded.inclusions.map((item) => ({
    id: item.id,
    title: item.title,
    body: item.body,
  }));

  const coordinateLabels: readonly JourneyMapCoordinateLabel[] | undefined =
    decoded.map.coordinateLabels?.map((label) => ({
      x: label.x,
      y: label.y,
      text: label.text,
      ...(label.anchor !== undefined ? { anchor: label.anchor } : {}),
    }));

  const mapStops: readonly JourneyMapStop[] = decoded.map.stops.map((stop) => ({
    stopId: stop.stopId,
    x: stop.x,
    y: stop.y,
    labelX: stop.labelX,
    labelY: stop.labelY,
    labelAnchor: stop.labelAnchor,
    progress: stop.progress,
  }));

  const map: JourneyMapConfig = {
    viewBox: decoded.map.viewBox,
    landmassPath: decoded.map.landmassPath,
    ...(decoded.map.islandPaths !== undefined ? { islandPaths: decoded.map.islandPaths } : {}),
    borderPaths: decoded.map.borderPaths,
    ...(coordinateLabels !== undefined ? { coordinateLabels } : {}),
    routeCurvePath: decoded.map.routeCurvePath,
    routeLength: decoded.map.routeLength,
    stops: mapStops,
    ariaLabel: decoded.map.ariaLabel,
  };

  const coverImage = normalizeMediaImage(decoded.coverImage);

  return {
    slug: decoded.slug,
    status: decoded.status,
    featured: decoded.featured,
    region: decoded.region,
    duration: decoded.duration,
    season: decoded.season,
    groupSize: decoded.groupSize,
    eyebrow: decoded.eyebrow,
    title: decoded.title,
    subtitle: decoded.subtitle,
    summary: decoded.summary,
    mapEyebrow: decoded.mapEyebrow,
    mapHeading: decoded.mapHeading,
    mapIntro: decoded.mapIntro,
    metaTitle: decoded.metaTitle,
    metaDescription: decoded.metaDescription,
    touristTypes: decoded.touristTypes,
    stops,
    inclusions,
    map,
    ...(coverImage ? { coverImage } : {}),
  };
}

function normalizeJourneyInput(
  decoded: Schema.Schema.Type<typeof JourneyPayloadSchema>,
): JourneyInput {
  return { ...normalizeJourney(decoded), sortOrder: decoded.sortOrder };
}

export function decodeJourneyInputEffect(
  raw: unknown,
): Effect.Effect<JourneyInput, ValidationError> {
  return Schema.decodeUnknownEffect(JourneyPayloadSchema)(raw).pipe(
    Effect.map(normalizeJourneyInput),
    Effect.mapError(validationErrorFromSchema),
  );
}

export function validateJourneyInput(raw: unknown): ValidationResult<JourneyInput> {
  const result = Schema.decodeUnknownResult(JourneyPayloadSchema)(raw);
  if (Result.isFailure(result)) {
    return { ok: false, error: validationErrorFromSchema(result.failure).message };
  }
  return { ok: true, data: normalizeJourneyInput(result.success) };
}

function rowToJourneyRecord(row: JourneyRow): JourneyRecord {
  return {
    ...normalizeJourney(row),
    id: row.id,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function readJourneyRecord(row: Record<string, unknown>): JourneyRecord {
  return rowToJourneyRecord(Result.getOrThrow(decodeJourneyRow(row)));
}

/** An unreadable row must not take public pages down. Use the built-in copy or leave it out. */
function readPublicJourney(row: Record<string, unknown>): Journey | undefined {
  const decoded = decodeJourneyRow(row);
  if (Result.isSuccess(decoded)) return normalizeJourney(decoded.success);
  return JOURNEYS.find((journey) => journey.slug === row.slug && journey.status === row.status);
}

export async function listPublicJourneys(db?: AppDb): Promise<readonly Journey[]> {
  if (!db) {
    return JOURNEYS;
  }

  await ensureSeededJourneys(db);
  const rows = await db
    .select(journeyColumns)
    .from(journeys)
    .where(ne(journeys.status, "draft"))
    .orderBy(asc(journeys.sortOrder), asc(journeys.createdAt));

  return rows.map(readPublicJourney).filter((journey) => journey !== undefined);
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
    .select(journeyColumns)
    .from(journeys)
    .where(and(eq(journeys.slug, slug), ne(journeys.status, "draft")))
    .limit(1);

  return row ? readPublicJourney(row) : undefined;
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
    .select(journeyColumns)
    .from(journeys)
    .orderBy(asc(journeys.sortOrder), asc(journeys.createdAt));

  return rows.map(readJourneyRecord);
}

export async function getJourneyRecordBySlug(
  db: AppDb,
  slug: string,
): Promise<JourneyRecord | undefined> {
  await ensureSeededJourneys(db);
  const [row] = await db
    .select(journeyColumns)
    .from(journeys)
    .where(eq(journeys.slug, slug))
    .limit(1);
  return row ? readJourneyRecord(row) : undefined;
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
    .returning(journeyColumns);

  if (inserted) {
    return readJourneyRecord(inserted);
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
    .returning(journeyColumns);

  return updated ? readJourneyRecord(updated) : undefined;
}

export async function deleteJourney(db: AppDb, slug: string): Promise<boolean> {
  const deleted = await db
    .delete(journeys)
    .where(eq(journeys.slug, slug))
    .returning({ id: journeys.id });

  return deleted.length > 0;
}

export interface JourneyRepositoryShape {
  readonly listPublic: () => Effect.Effect<readonly Journey[], StorageUnavailableError>;
  readonly listAll: () => Effect.Effect<readonly JourneyRecord[], StorageUnavailableError>;
  readonly getBySlug: (
    slug: string,
  ) => Effect.Effect<JourneyRecord, NotFoundError | StorageUnavailableError>;
  readonly create: (input: JourneyInput) => Effect.Effect<JourneyRecord, StorageUnavailableError>;
  readonly update: (
    slug: string,
    input: JourneyInput,
  ) => Effect.Effect<JourneyRecord, NotFoundError | StorageUnavailableError>;
  readonly remove: (slug: string) => Effect.Effect<void, NotFoundError | StorageUnavailableError>;
}

export class JourneyRepository extends Context.Service<JourneyRepository, JourneyRepositoryShape>()(
  "@albatross/JourneyRepository",
) {}

export const JourneyRepositoryLive = (db: AppDb): Layer.Layer<JourneyRepository> =>
  Layer.succeed(JourneyRepository, {
    listPublic: () =>
      repositoryEffect("JourneyRepository.listPublic", () => listPublicJourneys(db)),
    listAll: () => repositoryEffect("JourneyRepository.listAll", () => listAllJourneys(db)),
    getBySlug: (slug) =>
      repositoryEffect("JourneyRepository.getBySlug", () => getJourneyRecordBySlug(db, slug)).pipe(
        Effect.flatMap((record) =>
          record
            ? Effect.succeed(record)
            : Effect.fail(new NotFoundError({ message: `Journey "${slug}" not found.` })),
        ),
      ),
    create: (input) => repositoryEffect("JourneyRepository.create", () => createJourney(db, input)),
    update: (slug, input) =>
      repositoryEffect("JourneyRepository.update", () => updateJourney(db, slug, input)).pipe(
        Effect.flatMap((record) =>
          record
            ? Effect.succeed(record)
            : Effect.fail(new NotFoundError({ message: `Journey "${slug}" not found.` })),
        ),
      ),
    remove: (slug) =>
      repositoryEffect("JourneyRepository.remove", () => deleteJourney(db, slug)).pipe(
        Effect.flatMap((deleted) =>
          deleted
            ? Effect.void
            : Effect.fail(new NotFoundError({ message: `Journey "${slug}" not found.` })),
        ),
      ),
  });
