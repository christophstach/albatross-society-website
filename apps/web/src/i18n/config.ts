import { LOCALES } from "@albatross/contracts/limits";
import type { Locale } from "@albatross/contracts/schemas";

export const SUPPORTED_LOCALES = LOCALES;

export type { Locale };

export const DEFAULT_LOCALE: Locale = "en";

export interface LocaleMeta {
  readonly locale: Locale;
  readonly urlPrefix: "" | "/zh-hans" | "/zh-hant";
  readonly hreflang: Locale;
  readonly ogLocale: "en_US" | "zh_CN" | "zh_TW";
  readonly dir: "ltr";
  readonly nativeName: "English" | "简体中文" | "繁體中文";
}

export interface AlternatePath {
  readonly locale: Locale;
  readonly hreflang: Locale;
  readonly pathname: string;
}

export const LOCALE_METADATA: Record<Locale, LocaleMeta> = {
  en: {
    locale: "en",
    urlPrefix: "",
    hreflang: "en",
    ogLocale: "en_US",
    dir: "ltr",
    nativeName: "English",
  },
  "zh-Hans": {
    locale: "zh-Hans",
    urlPrefix: "/zh-hans",
    hreflang: "zh-Hans",
    ogLocale: "zh_CN",
    dir: "ltr",
    nativeName: "简体中文",
  },
  "zh-Hant": {
    locale: "zh-Hant",
    urlPrefix: "/zh-hant",
    hreflang: "zh-Hant",
    ogLocale: "zh_TW",
    dir: "ltr",
    nativeName: "繁體中文",
  },
};

const SUPPORTED_LOCALE_SET: ReadonlySet<string> = new Set(SUPPORTED_LOCALES);

const PREFIXED_LOCALES = [
  { locale: "zh-Hans" as const, prefix: "/zh-hans" },
  { locale: "zh-Hant" as const, prefix: "/zh-hant" },
] as const;

const BCP47_SUBTAG_PATTERN = /^[a-z0-9]+$/;

function splitPathAndSuffix(input: string): { readonly path: string; readonly suffix: string } {
  const trimmed = input.trim();
  const queryIndex = trimmed.indexOf("?");
  const hashIndex = trimmed.indexOf("#");

  let splitIndex = -1;
  if (queryIndex !== -1 && hashIndex !== -1) {
    splitIndex = Math.min(queryIndex, hashIndex);
  } else if (queryIndex !== -1) {
    splitIndex = queryIndex;
  } else if (hashIndex !== -1) {
    splitIndex = hashIndex;
  }

  if (splitIndex === -1) {
    return { path: trimmed, suffix: "" };
  }

  return {
    path: trimmed.slice(0, splitIndex),
    suffix: trimmed.slice(splitIndex),
  };
}

function normalizePath(rawPath: string): string {
  const withLeadingSlash = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  const collapsed = withLeadingSlash.replaceAll(/\/{2,}/g, "/");
  if (collapsed.length > 1 && collapsed.endsWith("/")) {
    return collapsed.slice(0, -1);
  }
  return collapsed;
}

function matchPrefixedLocale(
  normalizedPath: string,
): { readonly locale: Locale; readonly remainder: string } | undefined {
  const lowerPath = normalizedPath.toLowerCase();

  for (const entry of PREFIXED_LOCALES) {
    if (lowerPath === entry.prefix) {
      return { locale: entry.locale, remainder: "/" };
    }
    if (lowerPath.startsWith(`${entry.prefix}/`)) {
      return {
        locale: entry.locale,
        remainder: normalizedPath.slice(entry.prefix.length) || "/",
      };
    }
  }

  return undefined;
}

export function isLocale(value: string): value is Locale {
  return SUPPORTED_LOCALE_SET.has(value);
}

export function normalizeLocale(input?: string | null): Locale | undefined {
  if (!input) {
    return undefined;
  }

  const cleaned = input.trim().replaceAll("_", "-").toLowerCase();
  if (!cleaned) {
    return undefined;
  }

  const subtags = cleaned.split("-");
  if (subtags.some((tag) => !BCP47_SUBTAG_PATTERN.test(tag))) {
    return undefined;
  }

  const primary = subtags[0];
  if (primary === "en") {
    return "en";
  }

  if (primary === "zh") {
    const rest = subtags.slice(1);
    if (rest.includes("hant")) {
      return "zh-Hant";
    }
    if (rest.includes("hans")) {
      return "zh-Hans";
    }
    if (rest.includes("tw") || rest.includes("hk") || rest.includes("mo")) {
      return "zh-Hant";
    }
    if (rest.length === 0 || rest.includes("cn") || rest.includes("sg")) {
      return "zh-Hans";
    }
    return "zh-Hans";
  }

  return undefined;
}

export function getLocaleFromPathname(pathname: string): Locale {
  const { path } = splitPathAndSuffix(pathname);
  const normalized = normalizePath(path);
  return matchPrefixedLocale(normalized)?.locale ?? DEFAULT_LOCALE;
}

export function stripLocalePrefix(pathname: string): string {
  const { path, suffix } = splitPathAndSuffix(pathname);
  const normalized = normalizePath(path);
  const matched = matchPrefixedLocale(normalized);
  const unprefixed = matched ? normalizePath(matched.remainder) : normalized;
  return `${unprefixed}${suffix}`;
}

export function localizePath(pathname: string, locale: Locale): string {
  const { path, suffix } = splitPathAndSuffix(stripLocalePrefix(pathname));
  const normalized = normalizePath(path);
  const { urlPrefix } = LOCALE_METADATA[locale];

  if (!urlPrefix) {
    return `${normalized}${suffix}`;
  }

  const localizedPath = normalized === "/" ? urlPrefix : `${urlPrefix}${normalized}`;
  return `${localizedPath}${suffix}`;
}

export function getAlternatePaths(pathname: string): ReadonlyArray<AlternatePath> {
  const unprefixed = stripLocalePrefix(pathname);
  return SUPPORTED_LOCALES.map((locale) => ({
    locale,
    hreflang: LOCALE_METADATA[locale].hreflang,
    pathname: localizePath(unprefixed, locale),
  }));
}

interface LanguagePreference {
  readonly tag: string;
  readonly quality: number;
  readonly index: number;
}

export function negotiateLocale(acceptLanguage?: string | null): Locale {
  if (!acceptLanguage || !acceptLanguage.trim()) {
    return DEFAULT_LOCALE;
  }

  const preferences: LanguagePreference[] = [];
  const entries = acceptLanguage.split(",");

  for (let index = 0; index < entries.length; index += 1) {
    const rawEntry = entries[index]?.trim();
    if (!rawEntry) {
      continue;
    }

    const parts = rawEntry.split(";").map((part) => part.trim());
    const tag = parts[0];
    if (!tag) {
      continue;
    }

    let quality = 1;
    let validQuality = true;

    for (let i = 1; i < parts.length; i += 1) {
      const param = parts[i];
      if (!param) {
        continue;
      }

      const eqIndex = param.indexOf("=");
      if (eqIndex === -1) {
        continue;
      }

      const key = param.slice(0, eqIndex).trim().toLowerCase();
      if (key === "q") {
        const parsed = Number(param.slice(eqIndex + 1).trim());
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
          validQuality = false;
          break;
        }
        quality = parsed;
      }
    }

    if (validQuality && quality > 0) {
      preferences.push({ tag, quality, index });
    }
  }

  preferences.sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const preference of preferences) {
    if (preference.tag === "*") {
      return DEFAULT_LOCALE;
    }

    const matched = normalizeLocale(preference.tag);
    if (matched) {
      return matched;
    }
  }

  return DEFAULT_LOCALE;
}
