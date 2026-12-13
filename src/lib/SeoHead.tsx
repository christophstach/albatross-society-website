import { Head, Link, Meta, Script, Title } from "@solidjs/meta";
import { For, Show, createMemo } from "solid-js";
import { LOCALE_METADATA, SUPPORTED_LOCALES, localizePath, useI18n, type Locale } from "../i18n";
import {
  SITE_DEFAULTS,
  buildAlternateLinks,
  buildCanonicalUrl,
  buildPageTitle,
  serializeJsonLd,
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
  const { locale: contextLocale } = useI18n();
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
  const resolvedOgImage = createMemo(() => {
    const explicit = props.ogImage?.trim();
    if (explicit) return explicit;
    if (isNoIndex()) return undefined;
    return buildCanonicalUrl("/images/hero-iberia-golf.jpg", props.siteUrl);
  });
  const twitterCard = createMemo(() => {
    if (props.twitterCard) return props.twitterCard;
    return resolvedOgImage() ? "summary_large_image" : SITE_DEFAULTS.twitterCard;
  });
  const serializedJsonLd = createMemo(() =>
    props.jsonLd ? serializeJsonLd(props.jsonLd) : undefined,
  );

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
            <Meta name="twitter:image" content={image()} />
          </>
        )}
      </Show>
      <Show when={props.ogImageAlt?.trim()}>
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
        {(json) => <Script type="application/ld+json">{json()}</Script>}
      </Show>
    </Head>
  );
}
