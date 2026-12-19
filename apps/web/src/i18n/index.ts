export {
  DEFAULT_LOCALE,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  getAlternatePaths,
  getLocaleFromPathname,
  isLocale,
  localizePath,
  negotiateLocale,
  normalizeLocale,
  stripLocalePrefix,
  type AlternatePath,
  type Locale,
  type LocaleMeta,
} from "./config";
export { I18nProvider, useI18n, type I18nContextValue, type I18nProviderProps } from "./context";
export { DICTIONARIES, getDictionary, type Dictionary, type TranslationKey } from "./dictionaries";
export {
  createTranslator,
  formatCurrency,
  formatDate,
  formatNumber,
  interpolate,
  translate,
  type InterpolationParams,
  type Translator,
} from "./translator";
