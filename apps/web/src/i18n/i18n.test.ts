import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  DICTIONARIES,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  createTranslator,
  formatCurrency,
  formatDate,
  formatNumber,
  getAlternatePaths,
  getDictionary,
  getLocaleFromPathname,
  interpolate,
  isLocale,
  localizePath,
  negotiateLocale,
  normalizeLocale,
  stripLocalePrefix,
  translate,
} from "./index";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function collectLeafKeys(record: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];

  for (const [key, value] of Object.entries(record)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      keys.push(fullKey);
    } else if (isRecord(value)) {
      keys.push(...collectLeafKeys(value, fullKey));
    }
  }

  return keys.toSorted();
}

describe("locale configuration & normalization", () => {
  it("defines expected supported locales, default locale, and metadata", () => {
    expect(SUPPORTED_LOCALES).toEqual(["en", "zh-Hans", "zh-Hant"]);
    expect(DEFAULT_LOCALE).toBe("en");
    expect(LOCALE_METADATA.en).toEqual({
      locale: "en",
      urlPrefix: "",
      hreflang: "en",
      ogLocale: "en_US",
      dir: "ltr",
      nativeName: "English",
    });
    expect(LOCALE_METADATA["zh-Hans"]).toEqual({
      locale: "zh-Hans",
      urlPrefix: "/zh-hans",
      hreflang: "zh-Hans",
      ogLocale: "zh_CN",
      dir: "ltr",
      nativeName: "简体中文",
    });
    expect(LOCALE_METADATA["zh-Hant"]).toEqual({
      locale: "zh-Hant",
      urlPrefix: "/zh-hant",
      hreflang: "zh-Hant",
      ogLocale: "zh_TW",
      dir: "ltr",
      nativeName: "繁體中文",
    });
  });

  it("validates exact supported locale identifiers via isLocale", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("zh-Hans")).toBe(true);
    expect(isLocale("zh-Hant")).toBe(true);
    expect(isLocale("zh-hans")).toBe(false);
    expect(isLocale("zh-CN")).toBe(false);
    expect(isLocale("fr")).toBe(false);
  });

  it("normalizes BCP 47 language tags into supported locales", () => {
    expect(normalizeLocale("en")).toBe("en");
    expect(normalizeLocale("en-US")).toBe("en");
    expect(normalizeLocale("en-GB")).toBe("en");
    expect(normalizeLocale("en_AU")).toBe("en");

    expect(normalizeLocale("zh")).toBe("zh-Hans");
    expect(normalizeLocale("zh-CN")).toBe("zh-Hans");
    expect(normalizeLocale("zh_cn")).toBe("zh-Hans");
    expect(normalizeLocale("zh-SG")).toBe("zh-Hans");
    expect(normalizeLocale("zh-Hans")).toBe("zh-Hans");
    expect(normalizeLocale("zh-hans-CN")).toBe("zh-Hans");
    expect(normalizeLocale("zh-Hans-SG")).toBe("zh-Hans");

    expect(normalizeLocale("zh-TW")).toBe("zh-Hant");
    expect(normalizeLocale("zh-HK")).toBe("zh-Hant");
    expect(normalizeLocale("zh-MO")).toBe("zh-Hant");
    expect(normalizeLocale("zh-Hant")).toBe("zh-Hant");
    expect(normalizeLocale("zh-hant-TW")).toBe("zh-Hant");
    expect(normalizeLocale("zh-Hant-HK")).toBe("zh-Hant");

    expect(normalizeLocale("fr")).toBeUndefined();
    expect(normalizeLocale("de-DE")).toBeUndefined();
    expect(normalizeLocale("")).toBeUndefined();
    expect(normalizeLocale("   ")).toBeUndefined();
    expect(normalizeLocale(null)).toBeUndefined();
    expect(normalizeLocale(undefined)).toBeUndefined();
    expect(normalizeLocale("en/invalid")).toBeUndefined();
  });
});

describe("pathname locale helpers", () => {
  it("detects locale from pathname case-insensitively with segment boundaries", () => {
    expect(getLocaleFromPathname("/")).toBe("en");
    expect(getLocaleFromPathname("/tours")).toBe("en");
    expect(getLocaleFromPathname("/en/tours")).toBe("en");
    expect(getLocaleFromPathname("/zh-hanser")).toBe("en");
    expect(getLocaleFromPathname("/zh-hant-extra")).toBe("en");

    expect(getLocaleFromPathname("/zh-hans")).toBe("zh-Hans");
    expect(getLocaleFromPathname("/zh-hans/")).toBe("zh-Hans");
    expect(getLocaleFromPathname("/zh-hans/tours")).toBe("zh-Hans");
    expect(getLocaleFromPathname("/ZH-HANS/tours/scotland")).toBe("zh-Hans");
    expect(getLocaleFromPathname("/zh-hans?ref=nav")).toBe("zh-Hans");

    expect(getLocaleFromPathname("/zh-hant")).toBe("zh-Hant");
    expect(getLocaleFromPathname("/zh-hant/")).toBe("zh-Hant");
    expect(getLocaleFromPathname("/zh-Hant/tours")).toBe("zh-Hant");
    expect(getLocaleFromPathname("/zh-hant#top")).toBe("zh-Hant");
  });

  it("strips locale prefixes to canonical unprefixed pathnames", () => {
    expect(stripLocalePrefix("/")).toBe("/");
    expect(stripLocalePrefix("")).toBe("/");
    expect(stripLocalePrefix("tours")).toBe("/tours");
    expect(stripLocalePrefix("/tours/")).toBe("/tours");
    expect(stripLocalePrefix("/zh-hans")).toBe("/");
    expect(stripLocalePrefix("/zh-hans/")).toBe("/");
    expect(stripLocalePrefix("/zh-hans/tours")).toBe("/tours");
    expect(stripLocalePrefix("/ZH-HANT/tours/scotland/")).toBe("/tours/scotland");
    expect(stripLocalePrefix("/zh-hanser")).toBe("/zh-hanser");
    expect(stripLocalePrefix("/zh-hans/tours?page=2#results")).toBe("/tours?page=2#results");
  });

  it("localizes pathnames cleanly across locales without double prefixing", () => {
    expect(localizePath("/", "en")).toBe("/");
    expect(localizePath("/", "zh-Hans")).toBe("/zh-hans");
    expect(localizePath("/", "zh-Hant")).toBe("/zh-hant");

    expect(localizePath("/tours", "en")).toBe("/tours");
    expect(localizePath("/tours", "zh-Hans")).toBe("/zh-hans/tours");
    expect(localizePath("/tours", "zh-Hant")).toBe("/zh-hant/tours");

    expect(localizePath("/zh-hans/tours", "zh-Hant")).toBe("/zh-hant/tours");
    expect(localizePath("/zh-hant/tours", "en")).toBe("/tours");
    expect(localizePath("/zh-hans", "en")).toBe("/");
    expect(localizePath("/zh-hans", "zh-Hant")).toBe("/zh-hant");
    expect(localizePath("/zh-hans/tours?sort=asc#list", "zh-Hant")).toBe(
      "/zh-hant/tours?sort=asc#list",
    );
  });

  it("generates alternate paths for all supported locales", () => {
    expect(getAlternatePaths("/")).toEqual([
      { locale: "en", hreflang: "en", pathname: "/" },
      { locale: "zh-Hans", hreflang: "zh-Hans", pathname: "/zh-hans" },
      { locale: "zh-Hant", hreflang: "zh-Hant", pathname: "/zh-hant" },
    ]);

    expect(getAlternatePaths("/zh-hans/tours/scotland")).toEqual([
      { locale: "en", hreflang: "en", pathname: "/tours/scotland" },
      { locale: "zh-Hans", hreflang: "zh-Hans", pathname: "/zh-hans/tours/scotland" },
      { locale: "zh-Hant", hreflang: "zh-Hant", pathname: "/zh-hant/tours/scotland" },
    ]);
  });
});

describe("Accept-Language negotiation", () => {
  it("selects highest-weighted supported locale with stable tie-breaking", () => {
    expect(negotiateLocale("zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7")).toBe("zh-Hant");
    expect(negotiateLocale("fr-FR,fr;q=0.9,zh-CN;q=0.8,en;q=0.5")).toBe("zh-Hans");
    expect(negotiateLocale("en;q=0.5,zh-HK;q=0.9")).toBe("zh-Hant");
    expect(negotiateLocale("zh-Hans;q=0.8,en-GB;q=0.8")).toBe("zh-Hans");
    expect(negotiateLocale("en-GB;q=0.8,zh-Hans;q=0.8")).toBe("en");
  });

  it("excludes q=0 entries, handles wildcards, and falls back to DEFAULT_LOCALE", () => {
    expect(negotiateLocale("zh-CN;q=0,en;q=0.5")).toBe("en");
    expect(negotiateLocale("zh-TW;q=0")).toBe(DEFAULT_LOCALE);
    expect(negotiateLocale("de-DE,fr-FR;q=0.8")).toBe(DEFAULT_LOCALE);
    expect(negotiateLocale("*;q=0.9,zh-CN;q=0.5")).toBe(DEFAULT_LOCALE);
    expect(negotiateLocale("zh-CN;q=0.8,*;q=0.5")).toBe("zh-Hans");
    expect(negotiateLocale("zh-CN;q=invalid,zh-TW;q=0.7")).toBe("zh-Hant");
    expect(negotiateLocale("")).toBe(DEFAULT_LOCALE);
    expect(negotiateLocale(null)).toBe(DEFAULT_LOCALE);
    expect(negotiateLocale(undefined)).toBe(DEFAULT_LOCALE);
  });
});

describe("dictionaries, translation, interpolation, and Intl formatters", () => {
  it("maintains exact key parity across all supported locales", () => {
    const canonicalKeys = collectLeafKeys(DICTIONARIES[DEFAULT_LOCALE]);

    expect(canonicalKeys.length).toBeGreaterThanOrEqual(7);
    expect(canonicalKeys).toEqual(
      expect.arrayContaining([
        "a11y.loading",
        "a11y.skipToContent",
        "a11y.themeToggle",
        "meta.homeLabel",
        "meta.privacyTitle",
        "meta.notFoundTitle",
        "meta.siteName",
        "notFound.heading",
        "hero.title",
        "acrossIberia.stops.lisbon.title",
        "acrossIberia.inquireChapter",
        "inquiry.submitCta",
        "inquiry.privacyLink",
        "process.steps.consult.title",
        "faq.items.handicap.q",
        "concierge.wechat.value",
        "experiencesPage.timeline.slots.morning.golferTitle",
        "privacyPage.sections.collection.title",
        "footer.privacy",
        "footer.copyright",
      ]),
    );

    for (const locale of SUPPORTED_LOCALES) {
      expect(collectLeafKeys(DICTIONARIES[locale])).toEqual(canonicalKeys);
      expect(getDictionary(locale)).toBe(DICTIONARIES[locale]);

      for (const key of canonicalKeys) {
        // @ts-expect-error -- The keys are collected from the dictionary at run time, so they are plain strings.
        expect(translate(locale, key).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("translates keys for each locale and falls back safely for unknown runtime keys", () => {
    expect(translate("en", "meta.siteName")).toBe("Albatross Society");
    expect(translate("zh-Hans", "meta.privacyTitle")).toBe("隐私与保密承诺");
    expect(translate("zh-Hant", "meta.notFoundTitle")).toBe("找不到頁面");

    const tZhHans = createTranslator("zh-Hans");
    expect(tZhHans("a11y.skipToContent")).toBe("跳至主要内容");
    expect(tZhHans("meta.homeLabel")).toBe("首页");

    // @ts-expect-error -- Checks a key that the types rule out.
    expect(translate("zh-Hans", "missing.key")).toBe("missing.key");
  });

  it("interpolates named placeholders cleanly including zero values and preserves unknown tokens", () => {
    expect(interpolate("Hello, {name}!", { name: "Albatross" })).toBe("Hello, Albatross!");
    expect(interpolate("{count} tours available", { count: 0 })).toBe("0 tours available");
    expect(interpolate("{a} + {b} = {missing}", { a: 1, b: 2 })).toBe("1 + 2 = {missing}");
    expect(interpolate("Safe {toString}", { name: "test" })).toBe("Safe {toString}");
    expect(interpolate("Plain text")).toBe("Plain text");
  });

  it("formats dates, numbers, and currencies using Intl APIs for each locale", () => {
    const sampleDate = new Date("2026-05-15T00:00:00Z");
    const dateOptions: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    };

    expect(formatDate("en", sampleDate, dateOptions)).toBe(
      new Intl.DateTimeFormat("en", dateOptions).format(sampleDate),
    );
    expect(formatDate("zh-Hans", "2026-05-15T00:00:00Z", dateOptions)).toBe(
      new Intl.DateTimeFormat("zh-Hans", dateOptions).format(sampleDate),
    );
    expect(formatDate("zh-Hant", sampleDate.getTime(), dateOptions)).toBe(
      new Intl.DateTimeFormat("zh-Hant", dateOptions).format(sampleDate),
    );

    expect(formatNumber("en", 12345.67)).toBe(new Intl.NumberFormat("en").format(12345.67));
    expect(formatNumber("zh-Hans", 12345.67)).toBe(
      new Intl.NumberFormat("zh-Hans").format(12345.67),
    );

    expect(formatCurrency("en", 4500, "USD", { maximumFractionDigits: 0 })).toBe(
      new Intl.NumberFormat("en", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(4500),
    );
    expect(formatCurrency("zh-Hant", 4500, "TWD", { maximumFractionDigits: 0 })).toBe(
      new Intl.NumberFormat("zh-Hant", {
        style: "currency",
        currency: "TWD",
        maximumFractionDigits: 0,
      }).format(4500),
    );
  });
});
