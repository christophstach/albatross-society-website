import type { MediaImage, SiteMediaSlotGroup, SiteMediaSlotId } from "@albatross/contracts/schemas";

export { isSafeImageUrl } from "@albatross/contracts/limits";
export type { MediaImage, SiteMediaSlotGroup, SiteMediaSlotId };

export interface SiteMediaSlotDefinition {
  readonly slot: SiteMediaSlotId;
  readonly group: SiteMediaSlotGroup;
  readonly label: string;
  readonly description: string;
  readonly defaultImage: MediaImage;
}

export const DEFAULT_SITE_MEDIA: Readonly<Record<SiteMediaSlotId, MediaImage>> = {
  "home.hero": {
    url: "/images/hero-iberia-golf.webp",
    srcSet: "/images/hero-iberia-golf-mobile.webp 800w, /images/hero-iberia-golf.webp 1600w",
  },
  "home.featured": {
    url: "/images/iberia-comporta-dunes.webp",
    srcSet: "/images/iberia-comporta-dunes-sm.webp 640w, /images/iberia-comporta-dunes.webp 960w",
  },
  "home.pillar.golf": {
    url: "/images/iberia-fairway-morning.webp",
    srcSet: "/images/iberia-fairway-morning-sm.webp 640w, /images/iberia-fairway-morning.webp 960w",
  },
  "home.pillar.culture": {
    url: "/images/iberia-culture-valencia.webp",
    srcSet:
      "/images/iberia-culture-valencia-sm.webp 640w, /images/iberia-culture-valencia.webp 960w",
  },
  "home.pillar.gastronomy": {
    url: "/images/iberia-vineyard-dinner.webp",
    srcSet: "/images/iberia-vineyard-dinner-sm.webp 640w, /images/iberia-vineyard-dinner.webp 960w",
  },
  "home.pillar.hospitality": {
    url: "/images/iberia-boutique-estate.webp",
    srcSet: "/images/iberia-boutique-estate-sm.webp 640w, /images/iberia-boutique-estate.webp 960w",
  },
  "experiences.golf": {
    url: "/images/iberia-lisbon-sintra.webp",
    srcSet: "/images/iberia-lisbon-sintra-sm.webp 640w, /images/iberia-lisbon-sintra.webp 960w",
  },
  "experiences.culture": {
    url: "/images/iberia-culture-valencia.webp",
    srcSet:
      "/images/iberia-culture-valencia-sm.webp 640w, /images/iberia-culture-valencia.webp 960w",
  },
  "experiences.gastronomy": {
    url: "/images/iberia-vineyard-dinner.webp",
    srcSet: "/images/iberia-vineyard-dinner-sm.webp 640w, /images/iberia-vineyard-dinner.webp 960w",
  },
  "experiences.hospitality": {
    url: "/images/iberia-boutique-estate.webp",
    srcSet: "/images/iberia-boutique-estate-sm.webp 640w, /images/iberia-boutique-estate.webp 960w",
  },
  "about.editorial": {
    url: "/images/iberia-sotogrande-courtyard.webp",
    srcSet:
      "/images/iberia-sotogrande-courtyard-sm.webp 640w, /images/iberia-sotogrande-courtyard.webp 960w",
  },
};

export const SITE_MEDIA_SLOTS: readonly SiteMediaSlotDefinition[] = [
  {
    slot: "home.hero",
    group: "home",
    label: "Home Hero",
    description: "Full-bleed opening photograph on the homepage.",
    defaultImage: DEFAULT_SITE_MEDIA["home.hero"],
  },
  {
    slot: "home.featured",
    group: "home",
    label: "Home Featured Journey",
    description: "Editorial feature photograph for the highlighted journey on the homepage.",
    defaultImage: DEFAULT_SITE_MEDIA["home.featured"],
  },
  {
    slot: "home.pillar.golf",
    group: "home",
    label: "Home Pillar — Championship Golf",
    description: "Pillar card photograph for Championship Golf on the homepage.",
    defaultImage: DEFAULT_SITE_MEDIA["home.pillar.golf"],
  },
  {
    slot: "home.pillar.culture",
    group: "home",
    label: "Home Pillar — Cultural Access",
    description: "Pillar card photograph for Cultural Access on the homepage.",
    defaultImage: DEFAULT_SITE_MEDIA["home.pillar.culture"],
  },
  {
    slot: "home.pillar.gastronomy",
    group: "home",
    label: "Home Pillar — Gastronomy & Wine",
    description: "Pillar card photograph for Gastronomy & Wine on the homepage.",
    defaultImage: DEFAULT_SITE_MEDIA["home.pillar.gastronomy"],
  },
  {
    slot: "home.pillar.hospitality",
    group: "home",
    label: "Home Pillar — Boutique Hospitality",
    description: "Pillar card photograph for Boutique Hospitality on the homepage.",
    defaultImage: DEFAULT_SITE_MEDIA["home.pillar.hospitality"],
  },
  {
    slot: "experiences.golf",
    group: "experiences",
    label: "Experiences — Championship Golf",
    description: "Editorial photograph for the Championship Golf section on the Experiences page.",
    defaultImage: DEFAULT_SITE_MEDIA["experiences.golf"],
  },
  {
    slot: "experiences.culture",
    group: "experiences",
    label: "Experiences — Cultural Immersion",
    description: "Editorial photograph for the Cultural Immersion section on the Experiences page.",
    defaultImage: DEFAULT_SITE_MEDIA["experiences.culture"],
  },
  {
    slot: "experiences.gastronomy",
    group: "experiences",
    label: "Experiences — Gastronomy & Wine",
    description: "Editorial photograph for the Gastronomy & Wine section on the Experiences page.",
    defaultImage: DEFAULT_SITE_MEDIA["experiences.gastronomy"],
  },
  {
    slot: "experiences.hospitality",
    group: "experiences",
    label: "Experiences — Boutique Hospitality",
    description:
      "Editorial photograph for the Boutique Hospitality section on the Experiences page.",
    defaultImage: DEFAULT_SITE_MEDIA["experiences.hospitality"],
  },
  {
    slot: "about.editorial",
    group: "about",
    label: "About — Editorial Feature",
    description: "Editorial feature photograph on the About page.",
    defaultImage: DEFAULT_SITE_MEDIA["about.editorial"],
  },
] as const;

const SITE_MEDIA_SLOT_SET: ReadonlySet<string> = new Set(
  SITE_MEDIA_SLOTS.map((entry) => entry.slot),
);

export function isSiteMediaSlotId(value: string): value is SiteMediaSlotId {
  return SITE_MEDIA_SLOT_SET.has(value);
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
