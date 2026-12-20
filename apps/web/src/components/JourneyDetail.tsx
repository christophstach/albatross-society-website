import { For, Show } from "solid-js";
import { getLocalizedText, type Journey } from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
import { useI18n } from "../i18n";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";
import { RouteMap } from "./RouteMap";

export interface JourneyDetailProps {
  readonly journey: Journey;
}

export function JourneyDetail(props: JourneyDetailProps) {
  const { locale, t, localizePath } = useI18n();
  const siteMedia = useSiteMedia();

  const inquireHref = () => localizePath(`/inquire?journey=${props.journey.slug}`);
  const coverImage = () => {
    if (props.journey.coverImage?.url?.trim()) {
      return props.journey.coverImage;
    }
    if (props.journey.slug === "across-iberia") {
      return siteMedia()["home.featured"];
    }
    return undefined;
  };

  return (
    <>
      <section class="page-hero" aria-labelledby="journey-detail-heading">
        <div class="container">
          <nav class="journey-breadcrumb" aria-label={t("journeysPage.backToJourneys")}>
            <a class="journey-breadcrumb__link" href={localizePath("/journeys")}>
              <span aria-hidden="true">←</span>
              <span>{t("journeysPage.backToJourneys")}</span>
            </a>
          </nav>

          <span class="page-hero__eyebrow">
            {getLocalizedText(props.journey.eyebrow, locale())}
          </span>
          <h1 id="journey-detail-heading" class="page-hero__title">
            {getLocalizedText(props.journey.title, locale())}
          </h1>
          <p class="page-hero__lead">{getLocalizedText(props.journey.subtitle, locale())}</p>

          <dl class="journey-facts">
            <div class="journey-facts__item">
              <dt class="journey-facts__label">{t("hero.factRegionLabel")}</dt>
              <dd class="journey-facts__value">
                {getLocalizedText(props.journey.region, locale())}
              </dd>
            </div>
            <div class="journey-facts__item">
              <dt class="journey-facts__label">{t("journeysPage.durationLabel")}</dt>
              <dd class="journey-facts__value">
                {getLocalizedText(props.journey.duration, locale())}
              </dd>
            </div>
            <div class="journey-facts__item">
              <dt class="journey-facts__label">{t("journeysPage.seasonLabel")}</dt>
              <dd class="journey-facts__value">
                {getLocalizedText(props.journey.season, locale())}
              </dd>
            </div>
            <div class="journey-facts__item">
              <dt class="journey-facts__label">{t("journeysPage.groupSizeLabel")}</dt>
              <dd class="journey-facts__value">
                {getLocalizedText(props.journey.groupSize, locale())}
              </dd>
            </div>
          </dl>

          <Show when={coverImage()}>
            {(image) => {
              const srcSet = () => resolveMediaSrcSet(image());
              return (
                <figure class="journey-hero-media">
                  <img
                    class="journey-hero-media__image"
                    src={image().url}
                    srcset={srcSet()}
                    sizes={srcSet() ? "(max-width: 64rem) 100vw, 80vw" : undefined}
                    width={1600}
                    height={900}
                    alt={resolveMediaAlt(
                      image(),
                      locale(),
                      getLocalizedText(props.journey.title, locale()),
                    )}
                    fetchpriority="high"
                    decoding="async"
                  />
                </figure>
              );
            }}
          </Show>
        </div>
      </section>

      <section class="section" aria-labelledby="journey-map-heading">
        <div class="container">
          <div class="editorial-section-head">
            <div>
              <span class="eyebrow">{getLocalizedText(props.journey.mapEyebrow, locale())}</span>
              <h2 id="journey-map-heading" class="section-heading">
                {getLocalizedText(props.journey.mapHeading, locale())}
              </h2>
            </div>
            <p class="section-lead">{getLocalizedText(props.journey.mapIntro, locale())}</p>
          </div>
          <RouteMap journey={props.journey} />
        </div>
      </section>

      <section class="section section--subtle" aria-labelledby="journey-itinerary-heading">
        <div class="container">
          <h2 id="journey-itinerary-heading" class="section-heading">
            {t("journeysPage.itineraryHeading")}
          </h2>

          <div class="itinerary-list">
            <For each={props.journey.stops}>
              {(stop) => (
                <article class="itinerary-card">
                  <div class="itinerary-card__meta">
                    {`${getLocalizedText(stop.number, locale())} · ${getLocalizedText(stop.region, locale())}`}
                  </div>
                  <h3 class="itinerary-card__title">{getLocalizedText(stop.title, locale())}</h3>
                  <p class="itinerary-card__desc">{getLocalizedText(stop.summary, locale())}</p>
                  <dl class="itinerary-card__details">
                    <div>
                      <dt class="inquiry-info__label">{t("acrossIberia.golfLabel")}</dt>
                      <dd class="inquiry-info__value">{getLocalizedText(stop.golf, locale())}</dd>
                    </div>
                    <div>
                      <dt class="inquiry-info__label">{t("acrossIberia.cultureLabel")}</dt>
                      <dd class="inquiry-info__value">
                        {getLocalizedText(stop.culture, locale())}
                      </dd>
                    </div>
                    <div>
                      <dt class="inquiry-info__label">{t("acrossIberia.stayLabel")}</dt>
                      <dd class="inquiry-info__value">{getLocalizedText(stop.stay, locale())}</dd>
                    </div>
                  </dl>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <section class="section" aria-labelledby="journey-inclusions-heading">
        <div class="container">
          <h2 id="journey-inclusions-heading" class="section-heading">
            {t("journeysPage.inclusionsHeading")}
          </h2>

          <div class="inclusions-grid">
            <For each={props.journey.inclusions}>
              {(item) => (
                <article class="inclusion-card">
                  <h3>{getLocalizedText(item.title, locale())}</h3>
                  <p class="experience-card__desc">{getLocalizedText(item.body, locale())}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <section class="section section--dark" aria-labelledby="journey-cta-heading">
        <div class="container container--narrow">
          <h2 id="journey-cta-heading" class="section-heading">
            {t("journeysPage.ctaHeading")}
          </h2>
          <p class="section-lead">{t("journeysPage.ctaBody")}</p>
          <div style={{ "margin-block-start": "var(--space-8)" }}>
            <a class="btn btn--primary" href={inquireHref()}>
              {t("journeysPage.inquireJourneyCta")}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
