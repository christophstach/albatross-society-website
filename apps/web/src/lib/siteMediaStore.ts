import { isServer } from "@solidjs/web";
import { createEffect, createMemo, createSignal, type Accessor } from "solid-js";
import {
  DEFAULT_SITE_MEDIA,
  isSafeImageUrl,
  isSiteMediaSlotId,
  type MediaImage,
  type SiteMediaSlotId,
} from "../content/media";
import type { Locale } from "../i18n";

export type SiteMediaMap = Readonly<Record<SiteMediaSlotId, MediaImage>>;

const [cachedSiteMedia, setCachedSiteMedia] = createSignal<SiteMediaMap>(DEFAULT_SITE_MEDIA);

let inFlightRequest: Promise<void> | null = null;
let hasFetched = false;
// Raised by the test reset, so a response requested before it is ignored.
let generation = 0;

function sanitizeLocalizedAlt(value: unknown): MediaImage["alt"] {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  const en = typeof record.en === "string" ? record.en.trim() : "";
  const zhHans = typeof record["zh-Hans"] === "string" ? record["zh-Hans"].trim() : "";
  const zhHant = typeof record["zh-Hant"] === "string" ? record["zh-Hant"].trim() : "";

  if (!en && !zhHans && !zhHant) {
    return undefined;
  }

  return {
    en,
    "zh-Hans": zhHans,
    "zh-Hant": zhHant,
  };
}

function sanitizeMediaImage(value: unknown): MediaImage | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  if (typeof record.url !== "string") {
    return undefined;
  }

  const url = record.url.trim();
  if (!isSafeImageUrl(url)) {
    return undefined;
  }

  const key =
    typeof record.key === "string" && record.key.trim().length > 0 ? record.key.trim() : undefined;
  const srcSet =
    typeof record.srcSet === "string" && record.srcSet.trim().length > 0
      ? record.srcSet.trim()
      : undefined;
  const alt = sanitizeLocalizedAlt(record.alt);

  return {
    url,
    ...(key !== undefined ? { key } : {}),
    ...(alt !== undefined ? { alt } : {}),
    ...(srcSet !== undefined ? { srcSet } : {}),
  };
}

function ensureSiteMediaLoaded(): void {
  if (
    isServer ||
    typeof window === "undefined" ||
    typeof fetch !== "function" ||
    hasFetched ||
    inFlightRequest !== null
  ) {
    return;
  }

  const started = generation;
  inFlightRequest = (async () => {
    try {
      const response = await fetch("/api/site-media", {
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        return;
      }

      const payload = (await response.json()) as { slots?: Record<string, unknown> };
      if (started !== generation) return;
      if (payload.slots && typeof payload.slots === "object") {
        const next: Record<SiteMediaSlotId, MediaImage> = { ...DEFAULT_SITE_MEDIA };
        let hasUpdates = false;

        for (const [slot, candidate] of Object.entries(payload.slots)) {
          if (!isSiteMediaSlotId(slot)) {
            continue;
          }
          const sanitized = sanitizeMediaImage(candidate);
          if (sanitized) {
            next[slot] = sanitized;
            hasUpdates = true;
          }
        }

        if (hasUpdates) {
          setCachedSiteMedia(next);
        }
      }
      hasFetched = true;
    } catch {
      // Keep static fallback media when offline or in tests.
    } finally {
      if (started === generation) inFlightRequest = null;
    }
  })();
}

export function useSiteMedia(): Accessor<SiteMediaMap> {
  createEffect(
    () => (isServer ? null : true),
    (isClient) => {
      if (isClient) {
        ensureSiteMediaLoaded();
      }
    },
  );

  return cachedSiteMedia;
}

export function useSiteMediaSlot(slot: SiteMediaSlotId): Accessor<MediaImage> {
  const siteMedia = useSiteMedia();
  return createMemo(() => siteMedia()[slot]);
}

export function resolveMediaAlt(
  image: MediaImage | undefined,
  locale: Locale,
  fallback: string,
): string {
  const localized = image?.alt?.[locale]?.trim();
  return localized && localized.length > 0 ? localized : fallback;
}

export function resetSiteMediaStoreForTests(): void {
  generation += 1;
  hasFetched = false;
  inFlightRequest = null;
  setCachedSiteMedia(DEFAULT_SITE_MEDIA);
}
