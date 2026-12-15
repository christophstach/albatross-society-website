import { Head, Link, Meta, Script, Title } from "@solidjs/meta";
import { For, Show, createMemo } from "solid-js";
import { LOCALE_METADATA, SUPPORTED_LOCALES, localizePath, useI18n, type Locale } from "../i18n";
import {
  SITE_DEFAULTS,
  buildAlternateLinks,
  buildCanonicalUrl,
  buildPageTitle,
  serializeJsonLd,
  previewCard,
  previewImage,
  type JsonLdObject,
} from "./seo";

export interface SeoHeadProps {
  readonly title?: string;
  readonly description?: string;
  readonly pathname?: string;
  readonly canonicalUrl?: string;
  readonly locale?: Locale;
  readonly siteName?: string;
  readonly siteUrl?: string;
  readonly ogType?: "website" | "article";
  readonly ogImage?: string;
  readonly ogImageAlt?: string;
  readonly twitterCard?: "summary" | "summary_large_image";
  readonly noindex?: boolean;
  readonly noIndex?: boolean;
  readonly noFollow?: boolean;
  readonly jsonLd?: JsonLdObject | readonly JsonLdObject[];
}

export function SeoHead(props: SeoHeadProps) {
  const { locale: contextLocale, t } = useI18n();
  const activeLocale = createMemo<Locale>(() => props.locale ?? contextLocale());
  const resolvedSiteName = createMemo(() => props.siteName?.trim() || SITE_DEFAULTS.name);
  const fullTitle = createMemo(() => buildPageTitle(props.title, resolvedSiteName()));
  const description = createMemo(() => props.description?.trim() || undefined);
  const staging = import.meta.env.VITE_DEPLOY_STAGE === "staging";
  const isNoIndex = createMemo(() => Boolean(staging || props.noindex || props.noIndex));
  const isNoFollow = createMemo(() => Boolean(staging || props.noindex || props.noFollow));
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
    const entities: JsonLdObject[] = data ? (Array.isArray(data) ? [...data] : [data]) : [];
    const context = "https://schema.org";
    const localized = (relative: string) =>
      buildCanonicalUrl(localizePath(relative, activeLocale()), props.siteUrl);
    const website = localized("/");
    const crumbs = [{ name: t("meta.homeLabel"), item: website }];
    if (path.startsWith("/journeys/"))
      crumbs.push({ name: t("nav.journeys"), item: localized("/journeys") });
    if (path !== "/") crumbs.push({ name: props.title || fullTitle(), item: url });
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
      const id = url + "#main";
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
        ? { mainEntity: { "@type": main["@type"], "@id": url + "#main" } }
        : {}),
    });
    return serializeJsonLd(entities);
  });
  return (
    <Head>
      <Title>{fullTitle()}</Title>
      <Show when={description()}>
        {(content) => (
          <>
            <Meta name="description" content={content()} />
            <Meta property="og:description" content={content()} />
            <Meta name="twitter:description" content={content()} />
          </>
        )}
      </Show>
      <Show when={robots()}>{(content) => <Meta name="robots" content={content()} />}</Show>
      <Show when={canonicalUrl()}>
        {(href) => (
          <>
            <Link rel="canonical" href={href()} />
            <Meta property="og:url" content={href()} />
          </>
        )}
      </Show>
      <For each={alternateLinks()}>
        {(alt) => (
          <Link
            key={`hreflang-${alt.hreflang}`}
            rel="alternate"
            hreflang={alt.hreflang}
            href={alt.href}
          />
        )}
      </For>
      <Meta property="og:site_name" content={resolvedSiteName()} />
      <Meta property="og:locale" content={ogLocale()} />
      <For each={alternateOgLocales()}>
        {(altLocale) => (
          <Meta
            key={`og-locale-alt-${altLocale}`}
            property="og:locale:alternate"
            content={LOCALE_METADATA[altLocale].ogLocale}
          />
        )}
      </For>
      <Meta property="og:type" content={ogType()} />
      <Meta property="og:title" content={fullTitle()} />
      <Show when={resolvedOgImage()}>
        {(image) => (
          <>
            <Meta property="og:image" content={image()} />
            <Meta property="og:image:secure_url" content={image()} />
            <Meta property="og:image:type" content="image/jpeg" />
            <Meta property="og:image:width" content="1200" />
            <Meta property="og:image:height" content="630" />
            <Meta name="twitter:image" content={image()} />
          </>
        )}
      </Show>
      <Show when={imageAlt()}>
        {(alt) => (
          <>
            <Meta property="og:image:alt" content={alt()} />
            <Meta name="twitter:image:alt" content={alt()} />
          </>
        )}
      </Show>
      <Meta name="twitter:card" content={twitterCard()} />
      <Meta name="twitter:title" content={fullTitle()} />
      <Show when={serializedJsonLd()}>
        {(json) => (
          <Script key="page-schema" type="application/ld+json">
            {json()}
          </Script>
        )}
      </Show>
    </Head>
  );
}
