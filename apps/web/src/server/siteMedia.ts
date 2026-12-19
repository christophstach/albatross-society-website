import { eq } from "drizzle-orm";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { LocalizedText } from "../content/journeys/types.ts";
import {
  DEFAULT_SITE_MEDIA,
  SITE_MEDIA_SLOTS,
  isSafeImageUrl,
  isSiteMediaSlotId,
  type MediaImage,
  type SiteMediaSlotGroup,
  type SiteMediaSlotId,
} from "../content/media.ts";
import type { AppDb } from "../db/client.ts";
import { siteMedia, type SiteMediaRow } from "../db/schema.ts";
import { NotFoundError, ValidationError, validationErrorFromSchema } from "./errors.ts";
import { isValidMediaKey } from "./media.ts";

export interface SiteMediaInput {
  readonly imageUrl: string;
  readonly imageKey?: string | null;
  readonly alt?: LocalizedText | null;
}

export interface SiteMediaSlotEntry {
  readonly slot: SiteMediaSlotId;
  readonly group: SiteMediaSlotGroup;
  readonly label: string;
  readonly description: string;
  readonly image: MediaImage;
  readonly defaultImage: MediaImage;
  readonly isCustomized: boolean;
  readonly updatedAt?: string;
}

export type SiteMediaValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

interface InMemorySiteMediaRecord {
  readonly slot: SiteMediaSlotId;
  readonly imageUrl: string;
  readonly imageKey: string | null;
  readonly alt: LocalizedText | null;
  readonly updatedAt: Date;
}

const inMemorySiteMediaStore = new Map<SiteMediaSlotId, InMemorySiteMediaRecord>();

export function resetInMemorySiteMediaStore(): void {
  inMemorySiteMediaStore.clear();
}

const TrimmedString = Schema.String.pipe(Schema.decodeTo(Schema.Trim));

export const LocalizedTextSchema = Schema.Struct({
  en: TrimmedString,
  "zh-Hans": TrimmedString,
  "zh-Hant": TrimmedString,
});

export const SiteMediaPayloadSchema = Schema.Struct({
  imageUrl: TrimmedString.check(
    Schema.makeFilter((value) => isSafeImageUrl(value), {
      message:
        "imageUrl must be a valid relative /images/ or /api/media/ path, or an https:// URL.",
    }),
  ),
  imageKey: Schema.optional(
    Schema.NullOr(
      TrimmedString.check(
        Schema.makeFilter((value) => value.length === 0 || isValidMediaKey(value), {
          message: "imageKey is not a valid media key.",
        }),
      ),
    ),
  ),
  alt: Schema.optional(Schema.NullOr(LocalizedTextSchema)),
});

function normalizeSiteMediaInput(
  decoded: Schema.Schema.Type<typeof SiteMediaPayloadSchema>,
): SiteMediaInput {
  const imageKey = decoded.imageKey && decoded.imageKey.length > 0 ? decoded.imageKey : null;
  const alt =
    decoded.alt &&
    (decoded.alt.en.length > 0 ||
      decoded.alt["zh-Hans"].length > 0 ||
      decoded.alt["zh-Hant"].length > 0)
      ? decoded.alt
      : null;

  return {
    imageUrl: decoded.imageUrl,
    imageKey,
    alt,
  };
}

export function decodeSiteMediaInputEffect(
  raw: unknown,
): Effect.Effect<SiteMediaInput, ValidationError> {
  return Schema.decodeUnknownEffect(SiteMediaPayloadSchema)(raw).pipe(
    Effect.map(normalizeSiteMediaInput),
    Effect.mapError(validationErrorFromSchema),
  );
}

export function validateSiteMediaInput(raw: unknown): SiteMediaValidationResult<SiteMediaInput> {
  const result = Schema.decodeUnknownResult(SiteMediaPayloadSchema)(raw);
  if (Result.isFailure(result)) {
    return { ok: false, error: validationErrorFromSchema(result.failure).message };
  }
  return { ok: true, data: normalizeSiteMediaInput(result.success) };
}

function toIsoString(value: Date | number | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return new Date(value).toISOString();
}

function rowToMediaImage(row: Pick<SiteMediaRow, "imageUrl" | "imageKey" | "alt">): MediaImage {
  return {
    url: row.imageUrl,
    ...(row.imageKey ? { key: row.imageKey } : {}),
    ...(row.alt ? { alt: row.alt } : {}),
  };
}

async function fetchStoredRows(db?: AppDb): Promise<Map<SiteMediaSlotId, SiteMediaRow>> {
  const map = new Map<SiteMediaSlotId, SiteMediaRow>();

  if (!db) {
    for (const [slot, record] of inMemorySiteMediaStore.entries()) {
      map.set(slot, record);
    }
    return map;
  }

  const rows = await db.select().from(siteMedia);
  for (const row of rows) {
    if (isSiteMediaSlotId(row.slot)) {
      map.set(row.slot, row);
    }
  }
  return map;
}

export async function listSiteMedia(db?: AppDb): Promise<readonly SiteMediaSlotEntry[]> {
  const overrides = await fetchStoredRows(db);

  return SITE_MEDIA_SLOTS.map((definition) => {
    const override = overrides.get(definition.slot);
    if (!override) {
      return {
        slot: definition.slot,
        group: definition.group,
        label: definition.label,
        description: definition.description,
        image: definition.defaultImage,
        defaultImage: definition.defaultImage,
        isCustomized: false,
      };
    }

    return {
      slot: definition.slot,
      group: definition.group,
      label: definition.label,
      description: definition.description,
      image: rowToMediaImage(override),
      defaultImage: definition.defaultImage,
      isCustomized: true,
      updatedAt: toIsoString(override.updatedAt),
    };
  });
}

export async function getSiteMediaMap(
  db?: AppDb,
): Promise<Readonly<Record<SiteMediaSlotId, MediaImage>>> {
  const overrides = await fetchStoredRows(db);
  const result: Record<SiteMediaSlotId, MediaImage> = { ...DEFAULT_SITE_MEDIA };

  for (const [slot, row] of overrides.entries()) {
    result[slot] = rowToMediaImage(row);
  }

  return result;
}

export async function upsertSiteMediaSlot(
  db: AppDb | undefined,
  slot: SiteMediaSlotId,
  input: SiteMediaInput,
): Promise<SiteMediaSlotEntry> {
  const definition = SITE_MEDIA_SLOTS.find((entry) => entry.slot === slot);
  if (!definition) {
    throw new Error(`Unknown site media slot: ${slot}`);
  }

  const now = new Date();
  const imageKey = input.imageKey ?? null;
  const alt = input.alt ?? null;

  if (!db) {
    const record: InMemorySiteMediaRecord = {
      slot,
      imageUrl: input.imageUrl,
      imageKey,
      alt,
      updatedAt: now,
    };
    inMemorySiteMediaStore.set(slot, record);

    return {
      slot: definition.slot,
      group: definition.group,
      label: definition.label,
      description: definition.description,
      image: rowToMediaImage(record),
      defaultImage: definition.defaultImage,
      isCustomized: true,
      updatedAt: now.toISOString(),
    };
  }

  const [saved] = await db
    .insert(siteMedia)
    .values({
      slot,
      imageUrl: input.imageUrl,
      imageKey,
      alt,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: siteMedia.slot,
      set: {
        imageUrl: input.imageUrl,
        imageKey,
        alt,
        updatedAt: now,
      },
    })
    .returning();

  const row = saved ?? {
    slot,
    imageUrl: input.imageUrl,
    imageKey,
    alt,
    updatedAt: now,
  };

  return {
    slot: definition.slot,
    group: definition.group,
    label: definition.label,
    description: definition.description,
    image: rowToMediaImage(row),
    defaultImage: definition.defaultImage,
    isCustomized: true,
    updatedAt: toIsoString(row.updatedAt),
  };
}

export async function resetSiteMediaSlot(
  db: AppDb | undefined,
  slot: SiteMediaSlotId,
): Promise<SiteMediaSlotEntry> {
  const definition = SITE_MEDIA_SLOTS.find((entry) => entry.slot === slot);
  if (!definition) {
    throw new Error(`Unknown site media slot: ${slot}`);
  }

  if (!db) {
    inMemorySiteMediaStore.delete(slot);
  } else {
    await db.delete(siteMedia).where(eq(siteMedia.slot, slot));
  }

  return {
    slot: definition.slot,
    group: definition.group,
    label: definition.label,
    description: definition.description,
    image: definition.defaultImage,
    defaultImage: definition.defaultImage,
    isCustomized: false,
  };
}

export interface SiteMediaRepositoryShape {
  readonly list: () => Effect.Effect<readonly SiteMediaSlotEntry[]>;
  readonly getMap: () => Effect.Effect<Readonly<Record<SiteMediaSlotId, MediaImage>>>;
  readonly upsert: (
    slot: SiteMediaSlotId,
    input: SiteMediaInput,
  ) => Effect.Effect<SiteMediaSlotEntry, NotFoundError>;
  readonly reset: (slot: SiteMediaSlotId) => Effect.Effect<SiteMediaSlotEntry, NotFoundError>;
}

export class SiteMediaRepository extends Context.Service<
  SiteMediaRepository,
  SiteMediaRepositoryShape
>()("@albatross/SiteMediaRepository") {}

export const SiteMediaRepositoryLive = (db?: AppDb): Layer.Layer<SiteMediaRepository> =>
  Layer.succeed(SiteMediaRepository, {
    list: () => Effect.promise(() => listSiteMedia(db)),
    getMap: () => Effect.promise(() => getSiteMediaMap(db)),
    upsert: (slot, input) =>
      Effect.tryPromise({
        try: () => upsertSiteMediaSlot(db, slot, input),
        catch: (error) =>
          new NotFoundError({
            message: error instanceof Error ? error.message : `Unknown site media slot: ${slot}`,
          }),
      }),
    reset: (slot) =>
      Effect.tryPromise({
        try: () => resetSiteMediaSlot(db, slot),
        catch: (error) =>
          new NotFoundError({
            message: error instanceof Error ? error.message : `Unknown site media slot: ${slot}`,
          }),
      }),
  });
