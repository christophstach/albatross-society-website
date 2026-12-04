import { For, Show } from "solid-js";
import { getLocalizedText, type Journey } from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
import { useI18n } from "../i18n";
import { resolveMediaAlt } from "../lib/siteMediaStore";

export interface JourneyCardProps {
  readonly journey: Journey;
}

export function JourneyCard(props: JourneyCardProps) {
  const { locale, t, localizePath } = useI18n();

  const detailHref = () => localizePath(`/journeys/${props.journey.slug}`);
  const inquireHref = () => localizePath(`/inquire?journey=${props.journey.slug}`);
  const coverImage = () =>
    props.journey.coverImage?.url?.trim() ? props.journey.coverImage : undefined;

  return (
    <article class="journey-card">
      <Show when={coverImage()}>
        {(image) => {
          const srcSet = () => resolveMediaSrcSet(image());
          return (
            <div class="journey-card__media">
              <img
                class="journey-card__image"
                src={image().url}
                srcset={srcSet()}
                sizes={srcSet() ? "(max-width: 64rem) 100vw, 50vw" : undefined}
                width={960}
                height={600}
                alt={resolveMediaAlt(
                  image(),
                  locale(),
                  getLocalizedText(props.journey.title, locale()),
                )}
                loading="lazy"
                decoding="async"
              />
            </div>
          );
        }}
      </Show>

      <div class="journey-card__body">
        <span class="journey-card__eyebrow">
          {getLocalizedText(props.journey.eyebrow, locale())}
        </span>

        <h2 class="journey-card__title">
          <a href={detailHref()}>{getLocalizedText(props.journey.title, locale())}</a>
        </h2>

        <p class="journey-card__subtitle">{getLocalizedText(props.journey.subtitle, locale())}</p>

        <p class="journey-card__summary">{getLocalizedText(props.journey.summary, locale())}</p>

        <ul class="journey-card__stops-preview" aria-label={t("journeysPage.stopsLabel")}>
          <For each={props.journey.stops}>
            {(stop) => (
              <li>{`${getLocalizedText(stop.number, locale())} · ${getLocalizedText(stop.title, locale())}`}</li>
            )}
          </For>
        </ul>

        <dl class="journey-card__meta">
          <div class="journey-card__meta-item">
            <dt class="journey-card__meta-label">{t("hero.factRegionLabel")}</dt>
            <dd class="journey-card__meta-value">
              {getLocalizedText(props.journey.region, locale())}
            </dd>
          </div>
          <div class="journey-card__meta-item">
            <dt class="journey-card__meta-label">{t("journeysPage.durationLabel")}</dt>
            <dd class="journey-card__meta-value">
              {getLocalizedText(props.journey.duration, locale())}
            </dd>
          </div>
          <div class="journey-card__meta-item">
            <dt class="journey-card__meta-label">{t("journeysPage.seasonLabel")}</dt>
            <dd class="journey-card__meta-value">
              {getLocalizedText(props.journey.season, locale())}
            </dd>
          </div>
          <div class="journey-card__meta-item">
            <dt class="journey-card__meta-label">{t("journeysPage.groupSizeLabel")}</dt>
            <dd class="journey-card__meta-value">
              {getLocalizedText(props.journey.groupSize, locale())}
            </dd>
          </div>
        </dl>

        <div class="journey-card__actions">
          <a class="btn btn--primary" href={detailHref()}>
            {t("journeysPage.viewJourneyCta")}
          </a>
          <a class="btn btn--secondary" href={inquireHref()}>
            {t("journeysPage.inquireJourneyCta")}
          </a>
        </div>
      </div>
    </article>
  );
}
