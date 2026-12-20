import { Show } from "solid-js";
import { getLocalizedText, type Journey } from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
import { useI18n } from "../i18n";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";

export interface JourneyCardProps {
  readonly journey: Journey;
  readonly priority?: boolean;
  readonly headingLevel?: 2 | 3;
}

export function JourneyCard(props: JourneyCardProps) {
  const { locale, t, localizePath } = useI18n();
  const siteMedia = useSiteMedia();

  const detailHref = () => localizePath(`/journeys/${props.journey.slug}`);
  const coverImage = () => {
    if (props.journey.coverImage?.url?.trim()) {
      return props.journey.coverImage;
    }
    if (props.journey.slug === "across-iberia") {
      return siteMedia()["home.featured"];
    }
    return undefined;
  };

  const kicker = () => {
    const currentLocale = locale();
    const region = getLocalizedText(props.journey.region, currentLocale).trim();
    const duration = getLocalizedText(props.journey.duration, currentLocale)
      .split(" · ")[0]
      ?.trim();
    return [region, duration].filter(Boolean).join(" · ");
  };

  const titleLink = () => (
    <a href={detailHref()}>{getLocalizedText(props.journey.title, locale())}</a>
  );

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
                loading={props.priority ? "eager" : "lazy"}
                fetchpriority={props.priority ? "high" : "auto"}
                decoding="async"
              />
            </div>
          );
        }}
      </Show>

      <div class="journey-card__body">
        <Show when={kicker()}>{(meta) => <span class="journey-card__kicker">{meta()}</span>}</Show>

        <Show
          when={props.headingLevel === 3}
          fallback={<h2 class="journey-card__title">{titleLink()}</h2>}
        >
          <h3 class="journey-card__title">{titleLink()}</h3>
        </Show>

        <Show when={getLocalizedText(props.journey.summary, locale()).trim()}>
          {(summary) => <p class="journey-card__summary">{summary()}</p>}
        </Show>

        <div class="journey-card__actions">
          <a class="btn btn--primary" href={detailHref()}>
            {t("journeysPage.viewJourneyCta")}
          </a>
        </div>
      </div>
    </article>
  );
}
