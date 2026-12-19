import { For, createMemo } from "solid-js";
import { IberiaDirectory } from "../components/IberiaDirectory";
import { ProcessSteps } from "../components/ProcessSteps";
import { resolveMediaSrcSet } from "../content/media";
import { useI18n, type TranslationKey } from "../i18n";
import { SeoHead } from "../lib/SeoHead";
import { buildCanonicalUrl, createOrganizationJsonLd } from "../lib/seo";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";

interface ValueCardData {
  readonly id: string;
  readonly titleKey: TranslationKey;
  readonly bodyKey: TranslationKey;
}

const SOCIETY_VALUES: readonly ValueCardData[] = [
  {
    id: "unhurried",
    titleKey: "aboutPage.values.unhurried.title",
    bodyKey: "aboutPage.values.unhurried.body",
  },
  {
    id: "intimate",
    titleKey: "aboutPage.values.intimate.title",
    bodyKey: "aboutPage.values.intimate.body",
  },
  {
    id: "authentic",
    titleKey: "aboutPage.values.authentic.title",
    bodyKey: "aboutPage.values.authentic.body",
  },
];

interface CalendarWindowData {
  readonly id: string;
  readonly periodKey: TranslationKey;
  readonly titleKey: TranslationKey;
  readonly bodyKey: TranslationKey;
}

const CALENDAR_WINDOWS: readonly CalendarWindowData[] = [
  {
    id: "march",
    periodKey: "calendar.windows.march.period",
    titleKey: "calendar.windows.march.title",
    bodyKey: "calendar.windows.march.body",
  },
  {
    id: "spring",
    periodKey: "calendar.windows.spring.period",
    titleKey: "calendar.windows.spring.title",
    bodyKey: "calendar.windows.spring.body",
  },
  {
    id: "autumn",
    periodKey: "calendar.windows.autumn.period",
    titleKey: "calendar.windows.autumn.title",
    bodyKey: "calendar.windows.autumn.body",
  },
];

export default function AboutPage() {
  const { locale, t } = useI18n();
  const siteMedia = useSiteMedia();
  const editorialImage = createMemo(() => siteMedia()["about.editorial"]);

  const jsonLd = createMemo(() =>
    createOrganizationJsonLd({
      logo: buildCanonicalUrl("/icon-512.png"),
      type: "TravelAgency",
      name: t("meta.siteName"),
      description: t("meta.aboutDescription"),
    }),
  );

  return (
    <>
      <SeoHead
        title={t("meta.aboutTitle")}
        description={t("meta.aboutDescription")}
        pathname="/about"
        jsonLd={jsonLd()}
      />

      <section class="page-hero" aria-labelledby="about-page-heading">
        <div class="container">
          <span class="page-hero__eyebrow">{t("aboutPage.eyebrow")}</span>
          <h1 id="about-page-heading" class="page-hero__title">
            {t("aboutPage.heading")}
          </h1>
          <p class="page-hero__lead">{t("aboutPage.lead")}</p>
        </div>
      </section>

      <section class="section" aria-labelledby="about-story-heading">
        <div class="container">
          <div class="split-feature split-feature--portrait">
            <figure class="split-feature__media">
              <img
                class="split-feature__image split-feature__image--portrait"
                src={editorialImage().url}
                srcset={resolveMediaSrcSet(editorialImage())}
                sizes={
                  resolveMediaSrcSet(editorialImage())
                    ? "(max-width: 64rem) 100vw, 45vw"
                    : undefined
                }
                width={960}
                height={720}
                alt={resolveMediaAlt(
                  editorialImage(),
                  locale(),
                  t("experiences.items.stays.imageAlt"),
                )}
                loading="lazy"
                decoding="async"
              />
            </figure>

            <div class="split-feature__content">
              <h2 id="about-story-heading" class="section-heading">
                {t("aboutPage.storyHeading")}
              </h2>
              <div class="split-feature__body">
                <p>{t("aboutPage.storyP1")}</p>
                <p>{t("aboutPage.storyP2")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section section--subtle" aria-labelledby="about-values-heading">
        <div class="container">
          <h2 id="about-values-heading" class="section-heading">
            {t("aboutPage.valuesHeading")}
          </h2>

          <div class="values-grid">
            <For each={SOCIETY_VALUES}>
              {(item) => (
                <article class="value-card">
                  <h3>{t(item.titleKey)}</h3>
                  <p class="experience-card__desc">{t(item.bodyKey)}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      {/* Seasonal Calendar */}
      <section class="section section--ruled" aria-labelledby="about-calendar-heading">
        <div class="container">
          <div class="editorial-section-head">
            <div>
              <span class="eyebrow">{t("calendar.eyebrow")}</span>
              <h2 id="about-calendar-heading" class="section-heading">
                {t("calendar.heading")}
              </h2>
            </div>
            <p class="section-lead">{t("calendar.lead")}</p>
          </div>

          <div class="calendar-grid">
            <For each={CALENDAR_WINDOWS}>
              {(windowItem) => (
                <article class="calendar-window">
                  <span class="calendar-window__period">{t(windowItem.periodKey)}</span>
                  <h3 class="calendar-window__title">{t(windowItem.titleKey)}</h3>
                  <p class="calendar-window__body">{t(windowItem.bodyKey)}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <IberiaDirectory sectionClass="section--subtle" headingId="about-directory-heading" />

      <ProcessSteps sectionClass="section--ruled" headingId="about-process-heading" />

      <section class="section section--dark" aria-labelledby="about-fieldnote-heading">
        <div class="container">
          <article class="field-note">
            <div class="field-note__head">
              <span class="eyebrow">{t("fieldNote.eyebrow")}</span>
              <h2 id="about-fieldnote-heading" class="field-note__heading">
                {t("fieldNote.heading")}
              </h2>
            </div>
            <div class="field-note__body">
              <p>{t("fieldNote.body")}</p>
              <p class="field-note__meta">{t("fieldNote.meta")}</p>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
