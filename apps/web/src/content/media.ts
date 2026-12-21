import type { Locale } from "../i18n";

type LocalizedText = Readonly<Record<Locale, string>>;

export interface MediaImage {
  readonly url: string;
  readonly key?: string;
  readonly alt?: LocalizedText;
  readonly srcSet?: string;
}

export type SiteMediaSlotId =
  | "home.hero"
  | "home.featured"
  | "home.pillar.golf"
  | "home.pillar.culture"
  | "home.pillar.gastronomy"
  | "home.pillar.hospitality"
  | "experiences.golf"
  | "experiences.culture"
  | "experiences.gastronomy"
  | "experiences.hospitality"
  | "about.editorial";

export type SiteMediaSlotGroup = "home" | "experiences" | "about";

export interface SiteMediaSlotDefinition {
  readonly slot: SiteMediaSlotId;
  readonly group: SiteMediaSlotGroup;
  readonly label: string;
  readonly description: string;
  readonly defaultImage: MediaImage;
}

export const SITE_MEDIA_SLOTS: readonly SiteMediaSlotDefinition[] = [
  {
    slot: "home.hero",
    group: "home",
    label: "Home Hero",
    description: "Full-bleed opening photograph on the homepage.",
    defaultImage: {
      url: "/images/hero-iberia-golf.webp",
      srcSet: "/images/hero-iberia-golf-mobile.webp 800w, /images/hero-iberia-golf.webp 1600w",
    },
  },
  {
    slot: "home.featured",
    group: "home",
    label: "Home Featured Journey",
    description: "Editorial feature photograph for the highlighted journey on the homepage.",
    defaultImage: {
      url: "/images/iberia-comporta-dunes.webp",
      srcSet: "/images/iberia-comporta-dunes-sm.webp 640w, /images/iberia-comporta-dunes.webp 960w",
    },
  },
  {
    slot: "home.pillar.golf",
    group: "home",
    label: "Home Pillar — Championship Golf",
    description: "Pillar card photograph for Championship Golf on the homepage.",
    defaultImage: {
      url: "/images/iberia-fairway-morning.webp",
      srcSet:
        "/images/iberia-fairway-morning-sm.webp 640w, /images/iberia-fairway-morning.webp 960w",
    },
  },
  {
    slot: "home.pillar.culture",
    group: "home",
    label: "Home Pillar — Cultural Access",
    description: "Pillar card photograph for Cultural Access on the homepage.",
    defaultImage: {
      url: "/images/iberia-culture-valencia.webp",
      srcSet:
        "/images/iberia-culture-valencia-sm.webp 640w, /images/iberia-culture-valencia.webp 960w",
    },
  },
  {
    slot: "home.pillar.gastronomy",
    group: "home",
    label: "Home Pillar — Gastronomy & Wine",
    description: "Pillar card photograph for Gastronomy & Wine on the homepage.",
    defaultImage: {
      url: "/images/iberia-vineyard-dinner.webp",
      srcSet:
        "/images/iberia-vineyard-dinner-sm.webp 640w, /images/iberia-vineyard-dinner.webp 960w",
    },
  },
  {
    slot: "home.pillar.hospitality",
    group: "home",
    label: "Home Pillar — Boutique Hospitality",
    description: "Pillar card photograph for Boutique Hospitality on the homepage.",
    defaultImage: {
      url: "/images/iberia-boutique-estate.webp",
      srcSet:
        "/images/iberia-boutique-estate-sm.webp 640w, /images/iberia-boutique-estate.webp 960w",
    },
  },
  {
    slot: "experiences.golf",
    group: "experiences",
    label: "Experiences — Championship Golf",
    description: "Editorial photograph for the Championship Golf section on the Experiences page.",
    defaultImage: {
      url: "/images/iberia-lisbon-sintra.webp",
      srcSet: "/images/iberia-lisbon-sintra-sm.webp 640w, /images/iberia-lisbon-sintra.webp 960w",
    },
  },
  {
    slot: "experiences.culture",
    group: "experiences",
    label: "Experiences — Cultural Immersion",
    description: "Editorial photograph for the Cultural Immersion section on the Experiences page.",
    defaultImage: {
      url: "/images/iberia-culture-valencia.webp",
      srcSet:
        "/images/iberia-culture-valencia-sm.webp 640w, /images/iberia-culture-valencia.webp 960w",
    },
  },
  {
    slot: "experiences.gastronomy",
    group: "experiences",
    label: "Experiences — Gastronomy & Wine",
    description: "Editorial photograph for the Gastronomy & Wine section on the Experiences page.",
    defaultImage: {
      url: "/images/iberia-vineyard-dinner.webp",
      srcSet:
        "/images/iberia-vineyard-dinner-sm.webp 640w, /images/iberia-vineyard-dinner.webp 960w",
    },
  },
  {
    slot: "experiences.hospitality",
    group: "experiences",
    label: "Experiences — Boutique Hospitality",
    description:
      "Editorial photograph for the Boutique Hospitality section on the Experiences page.",
    defaultImage: {
      url: "/images/iberia-boutique-estate.webp",
      srcSet:
        "/images/iberia-boutique-estate-sm.webp 640w, /images/iberia-boutique-estate.webp 960w",
    },
  },
  {
    slot: "about.editorial",
    group: "about",
    label: "About — Editorial Feature",
    description: "Editorial feature photograph on the About page.",
    defaultImage: {
      url: "/images/iberia-sotogrande-courtyard.webp",
      srcSet:
        "/images/iberia-sotogrande-courtyard-sm.webp 640w, /images/iberia-sotogrande-courtyard.webp 960w",
    },
  },
] as const;

export const DEFAULT_SITE_MEDIA: Readonly<Record<SiteMediaSlotId, MediaImage>> = Object.fromEntries(
  SITE_MEDIA_SLOTS.map((entry) => [entry.slot, entry.defaultImage]),
) as Readonly<Record<SiteMediaSlotId, MediaImage>>;

const SITE_MEDIA_SLOT_SET: ReadonlySet<string> = new Set(
  SITE_MEDIA_SLOTS.map((entry) => entry.slot),
);

export function isSiteMediaSlotId(value: string): value is SiteMediaSlotId {
  return SITE_MEDIA_SLOT_SET.has(value);
}

const MAX_IMAGE_URL_LENGTH = 2048;

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return false;
  }

  // Disallow whitespace or ASCII control characters
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.codePointAt(i) ?? 0;
    if (code <= 0x20 || code === 0x7f) {
      return false;
    }
  }

  if (trimmed.startsWith("/images/") || trimmed.startsWith("/api/media/")) {
    if (trimmed.includes("..") || trimmed.includes("\\")) {
      return false;
    }
    return (
      trimmed.length > (trimmed.startsWith("/images/") ? "/images/".length : "/api/media/".length)
    );
  }

  if (trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" && parsed.hostname.length > 0;
    } catch {
      return false;
    }
  }

  return false;
}

export const RESPONSIVE_MEDIA_WIDTHS = [640, 960, 1200, 1600] as const;

export function buildResponsiveMediaSrcSet(
  url: string,
  widths: readonly number[] = RESPONSIVE_MEDIA_WIDTHS,
): string | undefined {
  const trimmed = url.trim();
  if (!trimmed.startsWith("/api/media/") || trimmed.includes("?") || trimmed.includes("#")) {
    return undefined;
  }

  return widths.map((w) => `${trimmed}?w=${w} ${w}w`).join(", ");
}

export function resolveMediaSrcSet(
  image: Pick<MediaImage, "url" | "srcSet"> | undefined,
  widths: readonly number[] = RESPONSIVE_MEDIA_WIDTHS,
): string | undefined {
  if (!image) {
    return undefined;
  }

  const explicit = image.srcSet?.trim();
  if (explicit) {
    return explicit;
  }

  return buildResponsiveMediaSrcSet(image.url, widths);
}
