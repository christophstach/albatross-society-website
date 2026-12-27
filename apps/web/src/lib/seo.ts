import { isValidMediaKey } from "@albatross/contracts/limits";
import { DEFAULT_LOCALE, getAlternatePaths, localizePath, type Locale } from "../i18n";

function readEnvString(key: "VITE_SITE_NAME" | "VITE_SITE_URL"): string | undefined {
  const value: unknown = import.meta.env[key];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export interface SiteDefaults {
  readonly name: string;
  readonly url: string;
  readonly locale: string;
  readonly ogType: "website" | "article";
  readonly twitterCard: "summary" | "summary_large_image";
}

export const DEFAULT_SITE_URL = "https://albatross-society.com";

export const SITE_DEFAULTS: SiteDefaults = {
  name: readEnvString("VITE_SITE_NAME") ?? "Albatross Society",
  url: (readEnvString("VITE_SITE_URL") ?? DEFAULT_SITE_URL).replace(/\/+$/, ""),
  locale: "en_US",
  ogType: "website",
  twitterCard: "summary_large_image",
};

export interface AlternateLink {
  readonly hreflang: Locale | "x-default";
  readonly href: string;
}

export type JsonLdValue = string | number | boolean | null | JsonLdObject | readonly JsonLdValue[];

export interface JsonLdObject {
  readonly "@context"?: string;
  readonly "@type": string;
  readonly [key: string]: JsonLdValue | undefined;
}

export type OrganizationSchemaType = "Organization" | "TravelAgency";

export interface OrganizationJsonLdInput {
  readonly type?: OrganizationSchemaType | undefined;
  readonly name?: string | undefined;
  readonly url?: string | undefined;
  readonly description?: string | undefined;
  readonly logo?: string | undefined;
  readonly sameAs?: readonly string[] | undefined;
}

export interface WebSiteJsonLdInput {
  readonly name?: string | undefined;
  readonly url?: string | undefined;
  readonly description?: string | undefined;
  readonly inLanguage?: Locale | undefined;
}

export interface TouristTripItineraryItem {
  readonly name: string;
  readonly description?: string | undefined;
  readonly url?: string | undefined;
}

export interface TouristTripJsonLdInput {
  readonly name: string;
  readonly description?: string | undefined;
  readonly url?: string | undefined;
  readonly inLanguage?: Locale | undefined;
  readonly touristType?: string | readonly string[] | undefined;
  readonly itinerary?: readonly TouristTripItineraryItem[] | undefined;
  readonly provider?: OrganizationJsonLdInput | undefined;
}

export function buildPageTitle(pageTitle?: string, siteName?: string): string {
  const resolvedSiteName = siteName?.trim() || SITE_DEFAULTS.name;
  const trimmedTitle = pageTitle?.trim();

  if (!trimmedTitle || trimmedTitle === resolvedSiteName) {
    return resolvedSiteName;
  }

  return `${trimmedTitle} | ${resolvedSiteName}`;
}

export function buildCanonicalUrl(pathname: string, siteUrl?: string): string | undefined {
  const rawBase = (siteUrl ?? SITE_DEFAULTS.url).trim();
  if (!rawBase) return undefined;

  let base: URL;
  try {
    base = new URL(rawBase);
  } catch {
    return undefined;
  }

  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return new URL(normalizedPath, base).toString();
}

export function buildAlternateLinks(pathname: string, siteUrl?: string): AlternateLink[] {
  const alternatePaths = getAlternatePaths(pathname);
  const links: AlternateLink[] = [];

  for (const alt of alternatePaths) {
    const href = buildCanonicalUrl(alt.pathname, siteUrl);
    if (!href) {
      return [];
    }
    links.push({ hreflang: alt.hreflang, href });
  }

  const defaultHref = buildCanonicalUrl(localizePath(pathname, DEFAULT_LOCALE), siteUrl);
  if (defaultHref) {
    links.push({ hreflang: "x-default", href: defaultHref });
  }

  return links;
}

function buildOrganizationFields(
  input: OrganizationJsonLdInput,
  defaultType: OrganizationSchemaType,
): JsonLdObject {
  const name = input.name?.trim() || SITE_DEFAULTS.name;
  const url = (input.url ?? SITE_DEFAULTS.url).trim();
  const description = input.description?.trim();
  const logo = input.logo?.trim();
  const sameAs = input.sameAs?.map((entry) => entry.trim()).filter((entry) => entry.length > 0);

  return {
    "@type": input.type ?? defaultType,
    name,
    ...(url ? { url } : {}),
    ...(description ? { description } : {}),
    ...(logo ? { logo } : {}),
    ...(sameAs && sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function createOrganizationJsonLd(input: OrganizationJsonLdInput = {}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    ...buildOrganizationFields(input, "Organization"),
  };
}

export function createWebSiteJsonLd(input: WebSiteJsonLdInput = {}): JsonLdObject {
  const name = input.name?.trim() || SITE_DEFAULTS.name;
  const url = (input.url ?? SITE_DEFAULTS.url).trim();
  const description = input.description?.trim();
  const inLanguage = input.inLanguage?.trim();

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name,
    ...(url ? { url } : {}),
    ...(description ? { description } : {}),
    ...(inLanguage ? { inLanguage } : {}),
  };
}

export function createTouristTripJsonLd(input: TouristTripJsonLdInput): JsonLdObject {
  const name = input.name.trim();
  const description = input.description?.trim();
  const url = input.url?.trim();
  const inLanguage = input.inLanguage?.trim();

  let touristType: string | string[] | undefined;
  if (typeof input.touristType === "string") {
    const trimmed = input.touristType.trim();
    if (trimmed) touristType = trimmed;
  } else if (input.touristType !== undefined) {
    const cleaned = input.touristType
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    if (cleaned.length > 0) touristType = cleaned;
  }

  const itineraryItems: JsonLdObject[] = [];
  if (input.itinerary) {
    for (const stop of input.itinerary) {
      const stopName = stop.name.trim();
      if (!stopName) continue;
      const stopDescription = stop.description?.trim();
      const stopUrl = stop.url?.trim();
      itineraryItems.push({
        "@type": "ListItem",
        position: itineraryItems.length + 1,
        item: {
          "@type": "TouristDestination",
          name: stopName,
          ...(stopDescription ? { description: stopDescription } : {}),
          ...(stopUrl ? { url: stopUrl } : {}),
        },
      });
    }
  }

  const provider = buildOrganizationFields(input.provider ?? {}, "TravelAgency");

  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name,
    ...(description ? { description } : {}),
    ...(url ? { url } : {}),
    ...(inLanguage ? { inLanguage } : {}),
    ...(touristType ? { touristType } : {}),
    ...(itineraryItems.length > 0
      ? {
          itinerary: {
            "@type": "ItemList",
            numberOfItems: itineraryItems.length,
            itemListElement: itineraryItems,
          },
        }
      : {}),
    provider,
  };
}

export function serializeJsonLd(data: JsonLdObject | readonly JsonLdObject[]): string {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

export function previewCard(path: string) {
  switch (path) {
    case "/":
      return "home";
    case "/about":
      return "about";
    case "/experiences":
      return "experiences";
    case "/privacy":
      return "privacy";
    case "/inquire":
      return "inquire";
    case "/journeys/across-iberia":
      return "iberia";
    default:
      return "journeys";
  }
}

export function previewImage(path: string, cover?: string, siteUrl = SITE_DEFAULTS.url) {
  const card = previewCard(path);
  const file = card === "iberia" ? "across-iberia" : card;
  const fallback = buildCanonicalUrl(`/images/og/${file}-v1.jpg`, siteUrl);
  if (path.startsWith("/journeys/") && cover) {
    try {
      const source = new URL(cover, siteUrl);
      const key = source.pathname.slice("/api/media/".length);
      if (
        source.pathname.startsWith("/api/media/") &&
        isValidMediaKey(key) &&
        source.origin === new URL(siteUrl).origin
      ) {
        return {
          url: buildCanonicalUrl(`/images/og/covers/${file}-v1/${key}.jpg`, siteUrl),
          custom: true,
        };
      }
    } catch {
      // Invalid media URLs use the branded card.
    }
  }
  return { url: fallback, custom: false };
}
