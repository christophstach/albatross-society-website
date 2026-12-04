import { eq } from "drizzle-orm";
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

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toIsoString(value: Date | number | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return new Date(value).toISOString();
}

function validateOptionalLocalizedAlt(
  raw: unknown,
): SiteMediaValidationResult<LocalizedText | null> {
  if (raw === undefined || raw === null) {
    return { ok: true, data: null };
  }

  if (!isPlainObject(raw)) {
    return { ok: false, error: "alt must be an object with en, zh-Hans, and zh-Hant." };
  }

  const en = raw.en;
  const zhHans = raw["zh-Hans"];
  const zhHant = raw["zh-Hant"];

  if (typeof en !== "string" || typeof zhHans !== "string" || typeof zhHant !== "string") {
    return {
      ok: false,
      error: "alt must contain string values for en, zh-Hans, and zh-Hant.",
    };
  }

  const trimmedEn = en.trim();
  const trimmedZhHans = zhHans.trim();
  const trimmedZhHant = zhHant.trim();

  if (trimmedEn.length === 0 && trimmedZhHans.length === 0 && trimmedZhHant.length === 0) {
    return { ok: true, data: null };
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

export function validateSiteMediaInput(raw: unknown): SiteMediaValidationResult<SiteMediaInput> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Site media payload must be a JSON object." };
  }

  if (typeof raw.imageUrl !== "string" || !isSafeImageUrl(raw.imageUrl)) {
    return {
      ok: false,
      error: "imageUrl must be a valid relative /images/ or /api/media/ path, or an https:// URL.",
    };
  }

  let imageKey: string | null = null;
  if (raw.imageKey !== undefined && raw.imageKey !== null) {
    if (typeof raw.imageKey !== "string") {
      return { ok: false, error: "imageKey must be a string." };
    }
    const trimmedKey = raw.imageKey.trim();
    if (trimmedKey.length > 0) {
      if (!isValidMediaKey(trimmedKey)) {
        return { ok: false, error: "imageKey is not a valid media key." };
      }
      imageKey = trimmedKey;
    }
  }

  const altResult = validateOptionalLocalizedAlt(raw.alt);
  if (!altResult.ok) {
    return altResult;
  }

  return {
    ok: true,
    data: {
      imageUrl: raw.imageUrl.trim(),
      imageKey,
      alt: altResult.data,
    },
  };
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
