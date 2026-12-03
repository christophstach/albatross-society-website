import { Head, Link, Meta, Script, Title } from "@solidjs/meta";
import { Show, createMemo } from "solid-js";
import {
  SITE_DEFAULTS,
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
  readonly siteName?: string;
  readonly siteUrl?: string;
  readonly ogType?: "website" | "article";
  readonly ogImage?: string;
  readonly ogImageAlt?: string;
  readonly twitterCard?: "summary" | "summary_large_image";
  readonly noIndex?: boolean;
  readonly noFollow?: boolean;
  readonly jsonLd?: JsonLdObject | readonly JsonLdObject[];
}

export function SeoHead(props: SeoHeadProps) {
  const resolvedSiteName = createMemo(() => props.siteName?.trim() || SITE_DEFAULTS.name);
  const fullTitle = createMemo(() => buildPageTitle(props.title, resolvedSiteName()));
  const description = createMemo(() => props.description?.trim() || undefined);
  const canonicalUrl = createMemo(() => {
    const explicit = props.canonicalUrl?.trim();
    if (explicit) return explicit;
    if (!props.pathname) return undefined;
    return buildCanonicalUrl(props.pathname, props.siteUrl);
  });
  const robots = createMemo(() => {
    if (!props.noIndex && !props.noFollow) return undefined;
    const indexDirective = props.noIndex ? "noindex" : "index";
    const followDirective = props.noFollow ? "nofollow" : "follow";
    return `${indexDirective}, ${followDirective}`;
  });
  const ogType = createMemo(() => props.ogType ?? SITE_DEFAULTS.ogType);
  const twitterCard = createMemo(() => props.twitterCard ?? SITE_DEFAULTS.twitterCard);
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
      <Meta property="og:site_name" content={resolvedSiteName()} />
      <Meta property="og:locale" content={SITE_DEFAULTS.locale} />
      <Meta property="og:type" content={ogType()} />
      <Meta property="og:title" content={fullTitle()} />
      <Show when={props.ogImage?.trim()}>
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
