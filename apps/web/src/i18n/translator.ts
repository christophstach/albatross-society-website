import { DEFAULT_LOCALE, type Locale } from "./config";
import { getDictionary, type Dictionary, type TranslationKey } from "./dictionaries";

export type InterpolationParams = Record<string, string | number>;

export type Translator = (key: TranslationKey, params?: InterpolationParams) => string;

const INTERPOLATION_PATTERN = /\{([a-zA-Z0-9_]+)\}/g;

const isBranch = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null;

function resolveDictionaryValue(dictionary: Dictionary, key: string): string | undefined {
  let current: unknown = dictionary;

  for (const segment of key.split(".")) {
    if (!isBranch(current) || !Object.hasOwn(current, segment)) {
      return undefined;
    }
    current = current[segment];
  }

  return typeof current === "string" ? current : undefined;
}

export function interpolate(template: string, params?: InterpolationParams): string {
  if (!params) {
    return template;
  }

  return template.replaceAll(INTERPOLATION_PATTERN, (match, token: string) => {
    if (Object.hasOwn(params, token)) {
      return String(params[token]);
    }
    return match;
  });
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: InterpolationParams,
): string {
  const localized = resolveDictionaryValue(getDictionary(locale), key);
  if (localized !== undefined) {
    return interpolate(localized, params);
  }

  if (locale !== DEFAULT_LOCALE) {
    const fallback = resolveDictionaryValue(getDictionary(DEFAULT_LOCALE), key);
    if (fallback !== undefined) {
      return interpolate(fallback, params);
    }
  }

  return key;
}

export function createTranslator(locale: Locale): Translator {
  return (key, params) => translate(locale, key, params);
}

export function formatDate(
  locale: Locale,
  value: Date | number | string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale, options).format(date);
}

export function formatNumber(
  locale: Locale,
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatCurrency(
  locale: Locale,
  amount: number,
  currency: string,
  options?: Omit<Intl.NumberFormatOptions, "style" | "currency">,
): string {
  return new Intl.NumberFormat(locale, {
    ...options,
    style: "currency",
    currency,
  }).format(amount);
}
