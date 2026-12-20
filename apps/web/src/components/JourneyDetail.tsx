import { For, Show, createMemo } from "solid-js";
import { getLocalizedText, type Journey } from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
import { useI18n } from "../i18n";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";

const FACTS = [
  ["region", "hero.factRegionLabel"],
  ["duration", "journeysPage.durationLabel"],
  ["season", "journeysPage.seasonLabel"],
  ["groupSize", "journeysPage.groupSizeLabel"],
] as const;

const STOP_DETAILS = [
  ["golf", "acrossIberia.golfLabel"],
  ["culture", "acrossIberia.cultureLabel"],
  ["stay", "acrossIberia.stayLabel"],
] as const;

export interface JourneyDetailProps {
  readonly journey: Journey;
}

export function JourneyDetail(props: JourneyDetailProps) {
  const { locale, t, localizePath } = useI18n();
  const siteMedia = useSiteMedia();

  const facts = createMemo(() =>
    FACTS.filter(([key]) => getLocalizedText(props.journey[key], locale()).trim()),
  );
  const stops = createMemo(() =>
    props.journey.stops.filter((stop) => getLocalizedText(stop.title, locale()).trim()),
  );
  const inclusions = createMemo(() =>
    props.journey.inclusions.filter((item) => getLocalizedText(item.title, locale()).trim()),
  );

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
          <a class="journey-back-link" href={localizePath("/journeys")}>
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 12H3m7-7-7 7 7 7" />
            </svg>
            <span>{t("journeysPage.backToJourneys")}</span>
          </a>
          <h1 id="journey-detail-heading" class="page-hero__title">
            {getLocalizedText(props.journey.title, locale())}
          </h1>
          <Show when={getLocalizedText(props.journey.subtitle, locale()).trim()}>
            {(subtitle) => <p class="page-hero__lead">{subtitle()}</p>}
          </Show>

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

          <Show when={facts().length > 0}>
            <dl class="journey-facts">
              <For each={facts()}>
                {([key, label]) => (
                  <div class="journey-facts__item">
                    <dt class="journey-facts__label">{t(label)}</dt>
                    <dd class="journey-facts__value">
                      {getLocalizedText(props.journey[key], locale())}
                    </dd>
                  </div>
                )}
              </For>
            </dl>
          </Show>
        </div>
      </section>

      <Show when={stops().length > 0}>
        <section class="section section--subtle" aria-labelledby="journey-itinerary-heading">
          <div class="container">
            <h2 id="journey-itinerary-heading" class="section-heading">
              {t("journeysPage.itineraryHeading")}
            </h2>

            <div class="itinerary-list">
              <For each={stops()}>
                {(stop) => (
                  <article class="itinerary-card">
                    <div class="itinerary-card__intro">
                      <div class="itinerary-card__meta">
                        <span class="itinerary-card__number">
                          {getLocalizedText(stop.number, locale())}
                        </span>
                        <span class="itinerary-card__region">
                          {getLocalizedText(stop.region, locale())}
                        </span>
                      </div>
                      <h3 class="itinerary-card__title">
                        {getLocalizedText(stop.title, locale())}
                      </h3>
                      <p class="itinerary-card__desc">{getLocalizedText(stop.summary, locale())}</p>
                    </div>
                    <dl class="itinerary-card__details">
                      <For each={STOP_DETAILS}>
                        {([key, label]) => (
                          <Show when={getLocalizedText(stop[key], locale()).trim()}>
                            {(value) => (
                              <div class="itinerary-card__detail-row">
                                <dt class="inquiry-info__label">{t(label)}</dt>
                                <dd class="inquiry-info__value">{value()}</dd>
                              </div>
                            )}
                          </Show>
                        )}
                      </For>
                    </dl>
                  </article>
                )}
              </For>
            </div>
          </div>
        </section>
      </Show>
      <Show when={inclusions().length > 0}>
        <section class="section" aria-labelledby="journey-inclusions-heading">
          <div class="container">
            <h2 id="journey-inclusions-heading" class="section-heading">
              {t("journeysPage.inclusionsHeading")}
            </h2>

            <div class="inclusions-grid">
              <For each={inclusions()}>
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
      </Show>
      <section class="section section--subtle" aria-labelledby="journey-cta-heading">
        <div class="container">
          <div class="home-closing">
            <div class="home-closing__copy">
              <h2 id="journey-cta-heading" class="home-closing__heading">
                {t("journeysPage.ctaHeading")}
              </h2>
              <p class="home-closing__lead">{t("journeysPage.ctaBody")}</p>
            </div>
            <div class="home-closing__actions">
              <a class="btn btn--primary" href={inquireHref()}>
                {t("journeysPage.inquireJourneyCta")}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
