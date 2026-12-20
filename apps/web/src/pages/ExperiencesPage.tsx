import { For } from "solid-js";
import { resolveMediaSrcSet, type SiteMediaSlotId } from "../content/media";
import { useI18n, type TranslationKey } from "../i18n";
import { SeoHead } from "../lib/SeoHead";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";

interface ExperienceFeatureData {
  readonly id: string;
  readonly slot: SiteMediaSlotId;
  readonly reverse: boolean;
  readonly subtle: boolean;
  readonly portrait: boolean;
  readonly titleKey: TranslationKey;
  readonly descriptionKey: TranslationKey;
  readonly highlightKey: TranslationKey;
  readonly imageAltKey: TranslationKey;
}

const EXPERIENCE_FEATURES: readonly ExperienceFeatureData[] = [
  {
    id: "golf",
    slot: "experiences.golf",
    reverse: false,
    subtle: false,
    portrait: false,
    titleKey: "experiences.items.golf.title",
    descriptionKey: "experiences.items.golf.description",
    highlightKey: "experiencesPage.pillarHighlights.golf",
    imageAltKey: "experiences.items.golf.imageAlt",
  },
  {
    id: "destinations",
    slot: "experiences.culture",
    reverse: true,
    subtle: true,
    portrait: false,
    titleKey: "experiences.items.destinations.title",
    descriptionKey: "experiences.items.destinations.description",
    highlightKey: "experiencesPage.pillarHighlights.destinations",
    imageAltKey: "experiences.items.destinations.imageAlt",
  },
  {
    id: "gastronomy",
    slot: "experiences.gastronomy",
    reverse: false,
    subtle: false,
    portrait: false,
    titleKey: "experiences.items.gastronomy.title",
    descriptionKey: "experiences.items.gastronomy.description",
    highlightKey: "experiencesPage.pillarHighlights.gastronomy",
    imageAltKey: "experiences.items.gastronomy.imageAlt",
  },
  {
    id: "stays",
    slot: "experiences.hospitality",
    reverse: true,
    subtle: true,
    portrait: false,
    titleKey: "experiences.items.stays.title",
    descriptionKey: "experiences.items.stays.description",
    highlightKey: "experiencesPage.pillarHighlights.stays",
    imageAltKey: "experiences.items.stays.imageAlt",
  },
];

interface ParallelPointData {
  readonly id: string;
  readonly titleKey: TranslationKey;
  readonly bodyKey: TranslationKey;
}

const PARALLEL_POINTS: readonly ParallelPointData[] = [
  {
    id: "culture",
    titleKey: "experiencesPage.parallelPoints.culture.title",
    bodyKey: "experiencesPage.parallelPoints.culture.body",
  },
  {
    id: "dining",
    titleKey: "experiencesPage.parallelPoints.dining.title",
    bodyKey: "experiencesPage.parallelPoints.dining.body",
  },
  {
    id: "wellness",
    titleKey: "experiencesPage.parallelPoints.wellness.title",
    bodyKey: "experiencesPage.parallelPoints.wellness.body",
  },
];

export default function ExperiencesPage() {
  const { locale, t, localizePath } = useI18n();
  const siteMedia = useSiteMedia();

  return (
    <>
      <SeoHead
        title={t("meta.experiencesTitle")}
        description={t("meta.experiencesDescription")}
        pathname="/experiences"
      />

      <section class="page-hero" aria-labelledby="experiences-page-heading">
        <div class="container">
          <span class="page-hero__eyebrow">{t("experiencesPage.eyebrow")}</span>
          <h1 id="experiences-page-heading" class="page-hero__title">
            {t("experiencesPage.heading")}
          </h1>
          <p class="page-hero__lead">{t("experiencesPage.lead")}</p>
        </div>
      </section>

      <For each={EXPERIENCE_FEATURES}>
        {(feature) => {
          const image = () => siteMedia()[feature.slot];
          return (
            <section
              class={feature.subtle ? "section section--subtle" : "section section--ruled"}
              aria-labelledby={`experience-${feature.id}-heading`}
            >
              <div class="container">
                <div
                  class={[
                    "split-feature",
                    feature.reverse && "split-feature--reverse",
                    feature.portrait && "split-feature--portrait",
                  ]}
                >
                  <figure class="split-feature__media">
                    <img
                      class={
                        feature.portrait
                          ? "split-feature__image split-feature__image--portrait"
                          : "split-feature__image"
                      }
                      src={image().url}
                      srcset={resolveMediaSrcSet(image())}
                      sizes={
                        resolveMediaSrcSet(image()) ? "(max-width: 64rem) 100vw, 50vw" : undefined
                      }
                      width={960}
                      height={720}
                      alt={resolveMediaAlt(image(), locale(), t(feature.imageAltKey))}
                      loading="lazy"
                      decoding="async"
                    />
                  </figure>

                  <div class="split-feature__content">
                    <h2 id={`experience-${feature.id}-heading`} class="section-heading">
                      {t(feature.titleKey)}
                    </h2>
                    <div class="split-feature__body">
                      <p>{t(feature.descriptionKey)}</p>
                      <p>{t(feature.highlightKey)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        }}
      </For>

      <section class="section section--ruled" aria-labelledby="experiences-timeline-heading">
        <div class="container">
          <div class="editorial-section-head">
            <div>
              <span class="eyebrow">{t("experiencesPage.timeline.eyebrow")}</span>
              <h2 id="experiences-timeline-heading" class="section-heading">
                {t("experiencesPage.timeline.heading")}
              </h2>
            </div>
            <p class="section-lead">{t("experiencesPage.timeline.lead")}</p>
          </div>

          <div class="parallel-timeline">
            <div class="parallel-timeline__header" aria-hidden="true">
              <span />
              <span>{t("experiencesPage.timeline.golferLabel")}</span>
              <span>{t("experiencesPage.timeline.companionLabel")}</span>
            </div>

            <div class="parallel-timeline__row">
              <span class="parallel-timeline__time">
                {t("experiencesPage.timeline.slots.morning.time")}
              </span>
              <div class="parallel-timeline__track">
                <span class="parallel-timeline__track-label">
                  {t("experiencesPage.timeline.golferLabel")}
                </span>
                <h3 class="parallel-timeline__title">
                  {t("experiencesPage.timeline.slots.morning.golferTitle")}
                </h3>
                <p class="parallel-timeline__body">
                  {t("experiencesPage.timeline.slots.morning.golferBody")}
                </p>
              </div>
              <div class="parallel-timeline__track">
                <span class="parallel-timeline__track-label">
                  {t("experiencesPage.timeline.companionLabel")}
                </span>
                <h3 class="parallel-timeline__title">
                  {t("experiencesPage.timeline.slots.morning.companionTitle")}
                </h3>
                <p class="parallel-timeline__body">
                  {t("experiencesPage.timeline.slots.morning.companionBody")}
                </p>
              </div>
            </div>

            <div class="parallel-timeline__row parallel-timeline__row--shared">
              <span class="parallel-timeline__time">
                {t("experiencesPage.timeline.slots.midday.time")}
              </span>
              <div class="parallel-timeline__track">
                <span class="parallel-timeline__track-label">
                  {t("experiencesPage.timeline.sharedLabel")}
                </span>
                <h3 class="parallel-timeline__title">
                  {t("experiencesPage.timeline.slots.midday.title")}
                </h3>
                <p class="parallel-timeline__body">
                  {t("experiencesPage.timeline.slots.midday.body")}
                </p>
              </div>
            </div>

            <div class="parallel-timeline__row">
              <span class="parallel-timeline__time">
                {t("experiencesPage.timeline.slots.afternoon.time")}
              </span>
              <div class="parallel-timeline__track">
                <span class="parallel-timeline__track-label">
                  {t("experiencesPage.timeline.golferLabel")}
                </span>
                <h3 class="parallel-timeline__title">
                  {t("experiencesPage.timeline.slots.afternoon.golferTitle")}
                </h3>
                <p class="parallel-timeline__body">
                  {t("experiencesPage.timeline.slots.afternoon.golferBody")}
                </p>
              </div>
              <div class="parallel-timeline__track">
                <span class="parallel-timeline__track-label">
                  {t("experiencesPage.timeline.companionLabel")}
                </span>
                <h3 class="parallel-timeline__title">
                  {t("experiencesPage.timeline.slots.afternoon.companionTitle")}
                </h3>
                <p class="parallel-timeline__body">
                  {t("experiencesPage.timeline.slots.afternoon.companionBody")}
                </p>
              </div>
            </div>

            <div class="parallel-timeline__row parallel-timeline__row--shared">
              <span class="parallel-timeline__time">
                {t("experiencesPage.timeline.slots.evening.time")}
              </span>
              <div class="parallel-timeline__track">
                <span class="parallel-timeline__track-label">
                  {t("experiencesPage.timeline.sharedLabel")}
                </span>
                <h3 class="parallel-timeline__title">
                  {t("experiencesPage.timeline.slots.evening.title")}
                </h3>
                <p class="parallel-timeline__body">
                  {t("experiencesPage.timeline.slots.evening.body")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section section--subtle" aria-labelledby="experiences-parallel-heading">
        <div class="container">
          <div class="editorial-section-head">
            <div>
              <span class="eyebrow">{t("experiencesPage.parallelEyebrow")}</span>
              <h2 id="experiences-parallel-heading" class="section-heading">
                {t("experiencesPage.parallelHeading")}
              </h2>
            </div>
            <p class="section-lead">{t("experiencesPage.parallelBody")}</p>
          </div>

          <div class="values-grid">
            <For each={PARALLEL_POINTS}>
              {(point) => (
                <article class="value-card">
                  <h3>{t(point.titleKey)}</h3>
                  <p class="experience-card__desc">{t(point.bodyKey)}</p>
                </article>
              )}
            </For>
          </div>

          <div style={{ "margin-block-start": "var(--space-10)" }}>
            <a class="btn btn--primary" href={localizePath("/inquire")}>
              {t("journeysPage.ctaButton")}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
