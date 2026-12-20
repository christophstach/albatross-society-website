import { For, createMemo } from "solid-js";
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

export default function AboutPage() {
  const { locale, t, localizePath } = useI18n();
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
          <h1 translate="no" id="about-page-heading" class="page-hero__title">
            {t("aboutPage.heading")}
          </h1>
          <p class="page-hero__lead">{t("aboutPage.lead")}</p>
        </div>
      </section>

      <section class="section" aria-labelledby="about-story-heading">
        <div class="container">
          <div class="split-feature">
            <figure class="split-feature__media">
              <img
                class="split-feature__image"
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
                fetchpriority="high"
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

      <ProcessSteps sectionClass="section--ruled" headingId="about-process-heading" />

      <section class="section section--subtle" aria-labelledby="about-closing-heading">
        <div class="container">
          <div class="home-closing">
            <div class="home-closing__copy">
              <h2 id="about-closing-heading" class="home-closing__heading">
                {t("inquiry.heading")}
              </h2>
              <p class="home-closing__lead">{t("inquiry.lead")}</p>
            </div>
            <div class="home-closing__actions">
              <a class="btn btn--primary" href={localizePath("/inquire")}>
                {t("nav.exploreCta")}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
