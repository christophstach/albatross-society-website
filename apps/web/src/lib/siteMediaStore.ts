import { isMediaImage } from "@albatross/contracts/guards";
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
import { publicApi } from "./api/public.ts";

export type SiteMediaMap = Readonly<Record<SiteMediaSlotId, MediaImage>>;

const [cachedSiteMedia, setCachedSiteMedia] = createSignal<SiteMediaMap>(DEFAULT_SITE_MEDIA);

let inFlightRequest: Promise<void> | null = null;
let hasFetched = false;
// Raised by the test reset, so a response requested before it is ignored.
let generation = 0;

/** The default stays wherever a slot is unknown, unreadable or points to an unsafe address. */
function mergeSlots(slots: Readonly<Record<string, unknown>>): SiteMediaMap {
  const merged: Record<SiteMediaSlotId, MediaImage> = { ...DEFAULT_SITE_MEDIA };
  for (const [slot, image] of Object.entries(slots)) {
    if (isSiteMediaSlotId(slot) && isMediaImage(image) && isSafeImageUrl(image.url)) {
      merged[slot] = image;
    }
  }
  return merged;
}

function ensureSiteMediaLoaded(): void {
  if (isServer || typeof window === "undefined" || hasFetched || inFlightRequest !== null) {
    return;
  }

  const started = generation;
  inFlightRequest = (async () => {
    try {
      const result = await publicApi.getSiteMedia();
      // Keep the default images when offline, or when the response breaks the contract.
      if (!result.ok || started !== generation) return;
      setCachedSiteMedia(mergeSlots(result.data.slots));
      hasFetched = true;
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
