import { useHead, type HeadTag } from "@solidjs/web";
import { createMemo } from "solid-js";
import { LOCALE_METADATA, SUPPORTED_LOCALES, localizePath, useI18n, type Locale } from "../i18n";
import {
  SITE_DEFAULTS,
  buildAlternateLinks,
  buildCanonicalUrl,
  buildPageTitle,
  previewCard,
  previewImage,
  serializeJsonLd,
  type JsonLdObject,
} from "./seo";

export interface SeoHeadProps {
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  readonly pathname?: string | undefined;
  readonly canonicalUrl?: string | undefined;
  readonly locale?: Locale | undefined;
  readonly siteName?: string | undefined;
  readonly siteUrl?: string | undefined;
  readonly ogType?: "website" | "article" | undefined;
  readonly ogImage?: string | undefined;
  readonly ogImageAlt?: string | undefined;
  readonly twitterCard?: "summary" | "summary_large_image" | undefined;
  readonly noindex?: boolean | undefined;
  readonly noIndex?: boolean | undefined;
  readonly noFollow?: boolean | undefined;
  readonly jsonLd?: JsonLdObject | readonly JsonLdObject[] | undefined;
}

function isNonProdStage(stage: string | undefined): boolean {
  const normalized = stage?.trim().toLowerCase();
  return Boolean(normalized && normalized !== "production");
}

export function SeoHead(props: SeoHeadProps) {
  const { locale: contextLocale, t } = useI18n();
  const activeLocale = createMemo<Locale>(() => props.locale ?? contextLocale());
  const resolvedSiteName = createMemo(() => props.siteName?.trim() || SITE_DEFAULTS.name);
  const fullTitle = createMemo(() => buildPageTitle(props.title, resolvedSiteName()));
  const description = createMemo(() => props.description?.trim() || undefined);
  const nonProd = isNonProdStage(import.meta.env.VITE_DEPLOY_STAGE);
  const isNoIndex = createMemo(() => Boolean(nonProd || props.noindex || props.noIndex));
  const isNoFollow = createMemo(() => Boolean(nonProd || props.noindex || props.noFollow));
  const canonicalUrl = createMemo(() => {
    const explicit = props.canonicalUrl?.trim();
    if (explicit) return explicit;
    if (!props.pathname) return undefined;
    return buildCanonicalUrl(localizePath(props.pathname, activeLocale()), props.siteUrl);
  });
  const alternateLinks = createMemo(() => {
    if (!props.pathname || isNoIndex()) return [];
    return buildAlternateLinks(props.pathname, props.siteUrl);
  });
  const ogLocale = createMemo(() => LOCALE_METADATA[activeLocale()].ogLocale);
  const alternateOgLocales = createMemo(() =>
    SUPPORTED_LOCALES.filter((candidate) => candidate !== activeLocale()),
  );
  const robots = createMemo(() => {
    if (!isNoIndex() && !isNoFollow()) return undefined;
    const indexDirective = isNoIndex() ? "noindex" : "index";
    const followDirective = isNoFollow() ? "nofollow" : "follow";
    return `${indexDirective}, ${followDirective}`;
  });
  const ogType = createMemo(() => props.ogType ?? SITE_DEFAULTS.ogType);
  const preview = createMemo(() =>
    props.pathname && !isNoIndex()
      ? previewImage(props.pathname, props.ogImage, props.siteUrl)
      : undefined,
  );
  const resolvedOgImage = createMemo(() => preview()?.url);
  const imageAlt = createMemo(() => {
    if (!resolvedOgImage()) return undefined;
    if (preview()?.custom) return props.ogImageAlt?.trim() || fullTitle();
    return t(`meta.${previewCard(props.pathname ?? "/")}Alt`);
  });
  const twitterCard = createMemo(() => {
    if (props.twitterCard) return props.twitterCard;
    return resolvedOgImage() ? "summary_large_image" : SITE_DEFAULTS.twitterCard;
  });
  const serializedJsonLd = createMemo(() => {
    const url = canonicalUrl();
    const path = props.pathname;
    if (!url || !path || isNoIndex()) return undefined;
    const data = props.jsonLd;
    const entities: JsonLdObject[] = data
      ? Array.isArray(data)
        ? [...(data as readonly JsonLdObject[])]
        : [data as JsonLdObject]
      : [];
    const context = "https://schema.org";
    const localized = (relative: string) =>
      buildCanonicalUrl(localizePath(relative, activeLocale()), props.siteUrl);
    const website = localized("/");
    const crumbs = [{ name: t("meta.homeLabel"), item: website }];
    if (path.startsWith("/journeys/")) {
      crumbs.push({ name: t("nav.journeys"), item: localized("/journeys") });
    }
    if (path !== "/") {
      crumbs.push({ name: props.title || fullTitle(), item: url });
    }
    const breadcrumb =
      crumbs.length > 1
        ? {
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((crumb, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: crumb.name,
              item: crumb.item,
            })),
          }
        : undefined;
    const pageType =
      path === "/journeys"
        ? "CollectionPage"
        : path === "/about"
          ? "AboutPage"
          : path === "/inquire"
            ? "ContactPage"
            : "WebPage";
    const main = entities.find(
      (entry) =>
        entry["@type"] === "ItemList" ||
        entry["@type"] === "TouristTrip" ||
        entry["@type"] === "TravelAgency",
    );
    if (main && path !== "/") {
      const id = `${url}#main`;
      entities[entities.indexOf(main)] = { ...main, "@id": id, image: resolvedOgImage() };
    }
    entities.push({
      "@context": context,
      "@type": pageType,
      name: fullTitle(),
      description: description(),
      url,
      inLanguage: activeLocale(),
      image: resolvedOgImage(),
      isPartOf: { "@type": "WebSite", url: website, name: resolvedSiteName() },
      breadcrumb,
      ...(main && path !== "/"
        ? { mainEntity: { "@type": main["@type"], "@id": `${url}#main` } }
        : {}),
    });
    return serializeJsonLd(entities);
  });

  useHead(() => {
    const tags: HeadTag[] = [{ tag: "title", props: { children: fullTitle() } }];

    const desc = description();
    if (desc) {
      tags.push(
        { tag: "meta", props: { name: "description", content: desc }, key: "meta-description" },
        {
          tag: "meta",
          props: { property: "og:description", content: desc },
          key: "og-description",
        },
        {
          tag: "meta",
          props: { name: "twitter:description", content: desc },
          key: "twitter-description",
        },
      );
    }

    const robotsValue = robots();
    if (robotsValue) {
      tags.push({ tag: "meta", props: { name: "robots", content: robotsValue }, key: "robots" });
    }

    const canonical = canonicalUrl();
    if (canonical) {
      tags.push(
        { tag: "link", props: { rel: "canonical", href: canonical }, key: "canonical" },
        { tag: "meta", props: { property: "og:url", content: canonical }, key: "og-url" },
      );
    }

    for (const alt of alternateLinks()) {
      tags.push({
        tag: "link",
        props: { rel: "alternate", hreflang: alt.hreflang, href: alt.href },
        key: `hreflang-${alt.hreflang}`,
      });
    }

    tags.push(
      {
        tag: "meta",
        props: { property: "og:site_name", content: resolvedSiteName() },
        key: "og-site-name",
      },
      { tag: "meta", props: { property: "og:locale", content: ogLocale() }, key: "og-locale" },
    );

    for (const altLocale of alternateOgLocales()) {
      tags.push({
        tag: "meta",
        props: {
          property: "og:locale:alternate",
          content: LOCALE_METADATA[altLocale].ogLocale,
        },
        key: `og-locale-alt-${altLocale}`,
      });
    }

    tags.push(
      { tag: "meta", props: { property: "og:type", content: ogType() }, key: "og-type" },
      { tag: "meta", props: { property: "og:title", content: fullTitle() }, key: "og-title" },
    );

    const image = resolvedOgImage();
    if (image) {
      tags.push(
        { tag: "meta", props: { property: "og:image", content: image }, key: "og-image" },
        {
          tag: "meta",
          props: { property: "og:image:secure_url", content: image },
          key: "og-image-secure",
        },
        {
          tag: "meta",
          props: { property: "og:image:type", content: "image/jpeg" },
          key: "og-image-type",
        },
        {
          tag: "meta",
          props: { property: "og:image:width", content: "1200" },
          key: "og-image-width",
        },
        {
          tag: "meta",
          props: { property: "og:image:height", content: "630" },
          key: "og-image-height",
        },
        {
          tag: "meta",
          props: { name: "twitter:image", content: image },
          key: "twitter-image",
        },
      );
    }

    const alt = imageAlt();
    if (alt) {
      tags.push(
        { tag: "meta", props: { property: "og:image:alt", content: alt }, key: "og-image-alt" },
        {
          tag: "meta",
          props: { name: "twitter:image:alt", content: alt },
          key: "twitter-image-alt",
        },
      );
    }

    tags.push(
      {
        tag: "meta",
        props: { name: "twitter:card", content: twitterCard() },
        key: "twitter-card",
      },
      {
        tag: "meta",
        props: { name: "twitter:title", content: fullTitle() },
        key: "twitter-title",
      },
    );

    const json = serializedJsonLd();
    if (json) {
      tags.push({
        tag: "script",
        props: { type: "application/ld+json", children: json },
        key: "page-schema",
      });
    }

    return tags;
  });

  return null;
}
