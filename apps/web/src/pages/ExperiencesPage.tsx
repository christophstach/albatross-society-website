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

      {/* Feature 1: Lead Editorial Spread */}
      {(() => {
        const golf = EXPERIENCE_FEATURES[0]!;
        const image = () => siteMedia()[golf.slot];
        return (
          <section class="section section--ruled" aria-labelledby={`experience-${golf.id}-heading`}>
            <div class="container">
              <div class="split-feature">
                <figure class="split-feature__media">
                  <img
                    class="split-feature__image"
                    src={image().url}
                    srcset={resolveMediaSrcSet(image())}
                    sizes={
                      resolveMediaSrcSet(image()) ? "(max-width: 64rem) 100vw, 55vw" : undefined
                    }
                    width={960}
                    height={640}
                    alt={resolveMediaAlt(image(), locale(), t(golf.imageAltKey))}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>

                <div class="split-feature__content">
                  <h2 id={`experience-${golf.id}-heading`} class="section-heading">
                    {t(golf.titleKey)}
                  </h2>
                  <div class="split-feature__body">
                    <p>{t(golf.descriptionKey)}</p>
                    <p>{t(golf.highlightKey)}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Features 2 & 3: Paired 2-Up Editorial Plates */}
      <section class="section section--subtle">
        <div class="container">
          <div class="experience-pair">
            <For each={EXPERIENCE_FEATURES.slice(1, 3)}>
              {(feature) => {
                const image = () => siteMedia()[feature.slot];
                return (
                  <article
                    class="experience-plate"
                    aria-labelledby={`experience-${feature.id}-heading`}
                  >
                    <figure class="experience-plate__media">
                      <img
                        class="experience-plate__image"
                        src={image().url}
                        srcset={resolveMediaSrcSet(image())}
                        sizes={
                          resolveMediaSrcSet(image()) ? "(max-width: 48rem) 100vw, 50vw" : undefined
                        }
                        width={960}
                        height={640}
                        alt={resolveMediaAlt(image(), locale(), t(feature.imageAltKey))}
                        loading="lazy"
                        decoding="async"
                      />
                    </figure>
                    <div class="experience-plate__content">
                      <h2 id={`experience-${feature.id}-heading`} class="experience-plate__heading">
                        {t(feature.titleKey)}
                      </h2>
                      <p class="experience-plate__body">{t(feature.descriptionKey)}</p>
                      <p class="experience-plate__body">{t(feature.highlightKey)}</p>
                    </div>
                  </article>
                );
              }}
            </For>
          </div>
        </div>
      </section>

      {/* Feature 4: Closing Reverse Spread */}
      {(() => {
        const stays = EXPERIENCE_FEATURES[3]!;
        const image = () => siteMedia()[stays.slot];
        return (
          <section
            class="section section--ruled"
            aria-labelledby={`experience-${stays.id}-heading`}
          >
            <div class="container">
              <div class="split-feature split-feature--reverse">
                <figure class="split-feature__media">
                  <img
                    class="split-feature__image"
                    src={image().url}
                    srcset={resolveMediaSrcSet(image())}
                    sizes={
                      resolveMediaSrcSet(image()) ? "(max-width: 64rem) 100vw, 55vw" : undefined
                    }
                    width={960}
                    height={640}
                    alt={resolveMediaAlt(image(), locale(), t(stays.imageAltKey))}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>

                <div class="split-feature__content">
                  <h2 id={`experience-${stays.id}-heading`} class="section-heading">
                    {t(stays.titleKey)}
                  </h2>
                  <div class="split-feature__body">
                    <p>{t(stays.descriptionKey)}</p>
                    <p>{t(stays.highlightKey)}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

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

          <table class="parallel-timeline">
            <thead class="parallel-timeline__header">
              <tr>
                <th scope="col">
                  <span class="sr-only">{t("experiencesPage.timeline.timeLabel")}</span>
                </th>
                <th scope="col">{t("experiencesPage.timeline.golferLabel")}</th>
                <th scope="col">{t("experiencesPage.timeline.companionLabel")}</th>
              </tr>
            </thead>

            <tbody class="parallel-timeline__body">
              <tr class="parallel-timeline__row">
                <th scope="row" class="parallel-timeline__time">
                  {t("experiencesPage.timeline.slots.morning.time")}
                </th>
                <td class="parallel-timeline__track">
                  <span class="parallel-timeline__track-label" aria-hidden="true">
                    {t("experiencesPage.timeline.golferLabel")}
                  </span>
                  <h3 class="parallel-timeline__title">
                    {t("experiencesPage.timeline.slots.morning.golferTitle")}
                  </h3>
                  <p class="parallel-timeline__body-copy">
                    {t("experiencesPage.timeline.slots.morning.golferBody")}
                  </p>
                </td>
                <td class="parallel-timeline__track">
                  <span class="parallel-timeline__track-label" aria-hidden="true">
                    {t("experiencesPage.timeline.companionLabel")}
                  </span>
                  <h3 class="parallel-timeline__title">
                    {t("experiencesPage.timeline.slots.morning.companionTitle")}
                  </h3>
                  <p class="parallel-timeline__body-copy">
                    {t("experiencesPage.timeline.slots.morning.companionBody")}
                  </p>
                </td>
              </tr>

              <tr class="parallel-timeline__row parallel-timeline__row--shared">
                <th scope="row" class="parallel-timeline__time">
                  {t("experiencesPage.timeline.slots.midday.time")}
                </th>
                <td class="parallel-timeline__track" colspan={2}>
                  <span class="parallel-timeline__track-label">
                    {t("experiencesPage.timeline.sharedLabel")}
                  </span>
                  <h3 class="parallel-timeline__title">
                    {t("experiencesPage.timeline.slots.midday.title")}
                  </h3>
                  <p class="parallel-timeline__body-copy">
                    {t("experiencesPage.timeline.slots.midday.body")}
                  </p>
                </td>
              </tr>

              <tr class="parallel-timeline__row">
                <th scope="row" class="parallel-timeline__time">
                  {t("experiencesPage.timeline.slots.afternoon.time")}
                </th>
                <td class="parallel-timeline__track">
                  <span class="parallel-timeline__track-label" aria-hidden="true">
                    {t("experiencesPage.timeline.golferLabel")}
                  </span>
                  <h3 class="parallel-timeline__title">
                    {t("experiencesPage.timeline.slots.afternoon.golferTitle")}
                  </h3>
                  <p class="parallel-timeline__body-copy">
                    {t("experiencesPage.timeline.slots.afternoon.golferBody")}
                  </p>
                </td>
                <td class="parallel-timeline__track">
                  <span class="parallel-timeline__track-label" aria-hidden="true">
                    {t("experiencesPage.timeline.companionLabel")}
                  </span>
                  <h3 class="parallel-timeline__title">
                    {t("experiencesPage.timeline.slots.afternoon.companionTitle")}
                  </h3>
                  <p class="parallel-timeline__body-copy">
                    {t("experiencesPage.timeline.slots.afternoon.companionBody")}
                  </p>
                </td>
              </tr>

              <tr class="parallel-timeline__row parallel-timeline__row--shared">
                <th scope="row" class="parallel-timeline__time">
                  {t("experiencesPage.timeline.slots.evening.time")}
                </th>
                <td class="parallel-timeline__track" colspan={2}>
                  <span class="parallel-timeline__track-label">
                    {t("experiencesPage.timeline.sharedLabel")}
                  </span>
                  <h3 class="parallel-timeline__title">
                    {t("experiencesPage.timeline.slots.evening.title")}
                  </h3>
                  <p class="parallel-timeline__body-copy">
                    {t("experiencesPage.timeline.slots.evening.body")}
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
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
