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

export const DEFAULT_SITE_URL = "https://albatross-society.org";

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
  readonly type?: OrganizationSchemaType;
  readonly name?: string;
  readonly url?: string;
  readonly description?: string;
  readonly logo?: string;
  readonly sameAs?: readonly string[];
}

export interface WebSiteJsonLdInput {
  readonly name?: string;
  readonly url?: string;
  readonly description?: string;
  readonly inLanguage?: Locale;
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

export function createOrganizationJsonLd(input: OrganizationJsonLdInput = {}): JsonLdObject {
  const name = input.name?.trim() || SITE_DEFAULTS.name;
  const url = (input.url ?? SITE_DEFAULTS.url).trim();
  const description = input.description?.trim();
  const logo = input.logo?.trim();
  const sameAs = input.sameAs?.filter((entry) => entry.trim().length > 0);

  return {
    "@context": "https://schema.org",
    "@type": input.type ?? "Organization",
    name,
    ...(url ? { url } : {}),
    ...(description ? { description } : {}),
    ...(logo ? { logo } : {}),
    ...(sameAs && sameAs.length > 0 ? { sameAs } : {}),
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

export function serializeJsonLd(data: JsonLdObject | readonly JsonLdObject[]): string {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
