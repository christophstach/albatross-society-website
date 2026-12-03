import { isServer } from "@solidjs/web";
import {
  createContext,
  createEffect,
  createMemo,
  useContext,
  type Accessor,
  type ParentProps,
} from "solid-js";
import {
  DEFAULT_LOCALE,
  LOCALE_METADATA,
  isLocale,
  localizePath as localizePathForLocale,
  type Locale,
  type LocaleMeta,
} from "./config";
import type { TranslationKey } from "./dictionaries";
import {
  formatCurrency as formatCurrencyForLocale,
  formatDate as formatDateForLocale,
  formatNumber as formatNumberForLocale,
  translate,
  type InterpolationParams,
} from "./translator";

export interface I18nContextValue {
  readonly locale: Accessor<Locale>;
  readonly meta: Accessor<LocaleMeta>;
  readonly t: (key: TranslationKey, params?: InterpolationParams) => string;
  readonly localizePath: (pathname: string, targetLocale?: Locale) => string;
  readonly formatDate: (
    value: Date | number | string,
    options?: Intl.DateTimeFormatOptions,
  ) => string;
  readonly formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  readonly formatCurrency: (
    amount: number,
    currency: string,
    options?: Omit<Intl.NumberFormatOptions, "style" | "currency">,
  ) => string;
}

export type I18nProviderProps = ParentProps<{
  locale: Accessor<Locale> | Locale;
}>;

const DEFAULT_I18N_CONTEXT: I18nContextValue = {
  locale: () => DEFAULT_LOCALE,
  meta: () => LOCALE_METADATA[DEFAULT_LOCALE],
  t: (key, params) => translate(DEFAULT_LOCALE, key, params),
  localizePath: (pathname, targetLocale = DEFAULT_LOCALE) =>
    localizePathForLocale(pathname, targetLocale),
  formatDate: (value, options) => formatDateForLocale(DEFAULT_LOCALE, value, options),
  formatNumber: (value, options) => formatNumberForLocale(DEFAULT_LOCALE, value, options),
  formatCurrency: (amount, currency, options) =>
    formatCurrencyForLocale(DEFAULT_LOCALE, amount, currency, options),
};

const I18nContext = createContext<I18nContextValue>(DEFAULT_I18N_CONTEXT);

export function I18nProvider(props: I18nProviderProps) {
  const locale: Accessor<Locale> = createMemo(() => {
    const source = props.locale;
    const resolved = typeof source === "function" ? source() : source;
    return isLocale(resolved) ? resolved : DEFAULT_LOCALE;
  });

  const meta: Accessor<LocaleMeta> = createMemo(() => LOCALE_METADATA[locale()]);

  if (!isServer) {
    createEffect(
      () => meta(),
      (currentMeta) => {
        if (typeof document !== "undefined") {
          document.documentElement.lang = currentMeta.locale;
          document.documentElement.dir = currentMeta.dir;
        }
      },
    );
  }

  const value: I18nContextValue = {
    locale,
    meta,
    t: (key, params) => translate(locale(), key, params),
    localizePath: (pathname, targetLocale) =>
      localizePathForLocale(pathname, targetLocale ?? locale()),
    formatDate: (dateValue, options) => formatDateForLocale(locale(), dateValue, options),
    formatNumber: (numericValue, options) => formatNumberForLocale(locale(), numericValue, options),
    formatCurrency: (amount, currency, options) =>
      formatCurrencyForLocale(locale(), amount, currency, options),
  };

  return <I18nContext value={value}>{props.children}</I18nContext>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
