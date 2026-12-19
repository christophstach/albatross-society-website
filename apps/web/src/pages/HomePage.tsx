import { For, Show, createMemo } from "solid-js";
import { IberiaDirectory } from "../components/IberiaDirectory";
import { InquiryForm } from "../components/InquiryForm";
import { JourneyCard } from "../components/JourneyCard";
import { ProcessSteps } from "../components/ProcessSteps";
import { RouteMap } from "../components/RouteMap";
import { ACROSS_IBERIA_JOURNEY, getLocalizedText } from "../content/journeys";
import { resolveMediaSrcSet, type SiteMediaSlotId } from "../content/media";
import { useI18n, type TranslationKey } from "../i18n";
import { SeoHead } from "../lib/SeoHead";
import { useJourneys } from "../lib/journeysStore";
import {
  buildCanonicalUrl,
  createOrganizationJsonLd,
  createTouristTripJsonLd,
  createWebSiteJsonLd,
} from "../lib/seo";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";

interface ExperienceCardData {
  readonly id: string;
  readonly slot: SiteMediaSlotId;
  readonly crop: "portrait" | "landscape";
  readonly titleKey: TranslationKey;
  readonly descriptionKey: TranslationKey;
  readonly imageAltKey: TranslationKey;
}

const EXPERIENCE_CARDS: readonly ExperienceCardData[] = [
  {
    id: "golf",
    slot: "home.pillar.golf",
    crop: "landscape",
    titleKey: "experiences.items.golf.title",
    descriptionKey: "experiences.items.golf.description",
    imageAltKey: "experiences.items.golf.imageAlt",
  },
  {
    id: "destinations",
    slot: "home.pillar.culture",
    crop: "portrait",
    titleKey: "experiences.items.destinations.title",
    descriptionKey: "experiences.items.destinations.description",
    imageAltKey: "experiences.items.destinations.imageAlt",
  },
  {
    id: "gastronomy",
    slot: "home.pillar.gastronomy",
    crop: "portrait",
    titleKey: "experiences.items.gastronomy.title",
    descriptionKey: "experiences.items.gastronomy.description",
    imageAltKey: "experiences.items.gastronomy.imageAlt",
  },
  {
    id: "stays",
    slot: "home.pillar.hospitality",
    crop: "landscape",
    titleKey: "experiences.items.stays.title",
    descriptionKey: "experiences.items.stays.description",
    imageAltKey: "experiences.items.stays.imageAlt",
  },
];

export default function HomePage() {
  const { locale, t, localizePath } = useI18n();
  const journeys = useJourneys();
  const siteMedia = useSiteMedia();

  const featuredJourneys = createMemo(() => {
    const all = journeys();
    const published = all.filter((item) => item.status === "published");
    const featured = published.filter((item) => item.featured);
    if (featured.length > 0) return featured;
    if (published.length > 0) return published;
    return [ACROSS_IBERIA_JOURNEY];
  });

  const singleJourney = createMemo(() => featuredJourneys()[0] ?? ACROSS_IBERIA_JOURNEY);

  const heroImage = createMemo(() => siteMedia()["home.hero"]);
  const heroAlt = createMemo(() => resolveMediaAlt(heroImage(), locale(), t("hero.imageAlt")));
  const featuredImage = createMemo(() => {
    const cover = singleJourney().coverImage;
    if (cover?.url && cover.url.trim().length > 0) {
      return cover;
    }
    return siteMedia()["home.featured"];
  });
  const featuredImageAlt = createMemo(() =>
    resolveMediaAlt(featuredImage(), locale(), t("differentWay.imageAlt")),
  );

  const jsonLd = createMemo(() => {
    const currentLocale = locale();
    return [
      createOrganizationJsonLd({
        logo: buildCanonicalUrl("/icon-512.png"),
        type: "TravelAgency",
        name: t("meta.siteName"),
        description: t("meta.homeDescription"),
      }),
      createWebSiteJsonLd({
        url: buildCanonicalUrl(localizePath("/")),
        name: t("meta.siteName"),
        description: t("meta.homeDescription"),
        inLanguage: currentLocale,
      }),
      ...featuredJourneys().map((journey) =>
        createTouristTripJsonLd({
          name: getLocalizedText(journey.title, currentLocale),
          description: getLocalizedText(journey.summary, currentLocale),
          url: buildCanonicalUrl(localizePath(`/journeys/${journey.slug}`)),
          inLanguage: currentLocale,
          touristType: journey.touristTypes,
          itinerary: journey.stops.map((stop) => ({
            name: getLocalizedText(stop.title, currentLocale),
            description: getLocalizedText(stop.summary, currentLocale),
          })),
          provider: {
            type: "TravelAgency",
            name: t("meta.siteName"),
          },
        }),
      ),
    ];
  });

  return (
    <>
      <SeoHead
        title={t("meta.homeTitle")}
        description={t("meta.homeDescription")}
        pathname="/"
        jsonLd={jsonLd()}
      />

      {/* Section 1: Full-Bleed Editorial Plate */}
      <section class="hero" aria-labelledby="home-hero-heading">
        <div class="hero__media">
          <img
            class="hero__image"
            src={heroImage().url}
            srcset={resolveMediaSrcSet(heroImage())}
            sizes={resolveMediaSrcSet(heroImage()) ? "100vw" : undefined}
            width={1600}
            height={900}
            alt={heroAlt()}
            fetchpriority="high"
            decoding="async"
          />
          <div class="hero__scrim" aria-hidden="true" />
        </div>

        <div class="hero__content">
          <div class="container">
            <span class="hero__eyebrow">{t("hero.eyebrow")}</span>
            <h1 id="home-hero-heading" class="hero__title">
              {t("hero.title")}
            </h1>
            <p class="hero__subtitle">{t("hero.subtitle")}</p>

            <div class="hero__actions">
              <a class="btn btn--primary" href={localizePath("/journeys")}>
                {t("hero.primaryCta")}
              </a>
              <a class="btn btn--ghost-light" href={localizePath("/inquire")}>
                {t("hero.secondaryCta")}
              </a>
            </div>

            <dl class="hero__facts">
              <div class="hero__fact">
                <dt class="hero__fact-label">{t("hero.factCircleLabel")}</dt>
                <dd class="hero__fact-value">{t("hero.factCircleValue")}</dd>
              </div>
              <div class="hero__fact">
                <dt class="hero__fact-label">{t("hero.factRegionLabel")}</dt>
                <dd class="hero__fact-value">{t("hero.factRegionValue")}</dd>
              </div>
              <div class="hero__fact">
                <dt class="hero__fact-label">{t("hero.factPaceLabel")}</dt>
                <dd class="hero__fact-value">{t("hero.factPaceValue")}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Section 2: Perspective — Asymmetric Editorial Spread */}
      <section class="section section--ruled" aria-labelledby="home-approach-heading">
        <div class="container">
          <div class="approach" data-reveal="">
            <div>
              <span class="eyebrow">{t("approach.eyebrow")}</span>
              <h2 id="home-approach-heading" class="section-heading">
                {t("approach.heading")}
              </h2>
            </div>

            <div class="approach__body">
              <p class="approach__lead">{t("approach.lead")}</p>
              <p>{t("approach.body")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Companions — Portrait Editorial Feature */}
      <section class="section section--subtle" aria-labelledby="home-different-heading">
        <div class="container">
          <div class="split-feature split-feature--portrait" data-reveal="">
            <figure class="split-feature__media">
              <img
                class="split-feature__image split-feature__image--portrait"
                src={featuredImage().url}
                srcset={resolveMediaSrcSet(featuredImage())}
                sizes={
                  resolveMediaSrcSet(featuredImage()) ? "(max-width: 64rem) 100vw, 45vw" : undefined
                }
                width={960}
                height={720}
                alt={featuredImageAlt()}
                loading="lazy"
                decoding="async"
              />
              <figcaption class="split-feature__caption">
                {t("differentWay.imageCaption")}
              </figcaption>
            </figure>

            <div class="split-feature__content">
              <span class="eyebrow">{t("differentWay.eyebrow")}</span>
              <h2 id="home-different-heading" class="section-heading">
                {t("differentWay.heading")}
              </h2>
              <div class="split-feature__body">
                <p>{t("differentWay.paragraph1")}</p>
                <p>{t("differentWay.paragraph2")}</p>
              </div>
              <div class="split-feature__cta">
                <a class="text-link" href={localizePath("/experiences")}>
                  {t("experiences.cta")}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Featured Journey Atlas */}
      <section class="section section--ruled" aria-labelledby="home-route-heading">
        <div class="container" data-reveal="">
          <Show
            when={featuredJourneys().length === 1}
            fallback={
              <>
                <div class="editorial-section-head">
                  <div>
                    <span class="eyebrow">{t("journeysPage.collectionEyebrow")}</span>
                    <h2 id="home-route-heading" class="section-heading">
                      {t("journeysPage.collectionHeading")}
                    </h2>
                  </div>
                  <p class="section-lead">{t("journeysPage.collectionLead")}</p>
                </div>
                <div class="journey-catalog">
                  <For each={featuredJourneys()}>
                    {(journey) => <JourneyCard journey={journey} />}
                  </For>
                </div>
                <div class="experience-grid__cta">
                  <a class="text-link" href={localizePath("/journeys")}>
                    {t("journeysPage.backToJourneys")}
                  </a>
                </div>
              </>
            }
          >
            <div class="editorial-section-head">
              <div>
                <span class="eyebrow">
                  {getLocalizedText(singleJourney().mapEyebrow, locale())}
                </span>
                <h2 id="home-route-heading" class="section-heading">
                  {getLocalizedText(singleJourney().mapHeading, locale())}
                </h2>
              </div>
              <p class="section-lead">{getLocalizedText(singleJourney().mapIntro, locale())}</p>
            </div>
            <RouteMap journey={singleJourney()} />
            <div class="experience-grid__cta">
              <a
                class="btn btn--secondary"
                href={localizePath(`/journeys/${singleJourney().slug}`)}
              >
                {t("journeysPage.viewJourneyCta")}
              </a>
            </div>
          </Show>
        </div>
      </section>

      {/* Section 5: Four Editorial Folio Pillars (Borderless Asymmetric Spread) */}
      <section class="section section--subtle" aria-labelledby="home-experiences-heading">
        <div class="container">
          <div class="editorial-section-head" data-reveal="">
            <div>
              <span class="eyebrow">{t("experiences.eyebrow")}</span>
              <h2 id="home-experiences-heading" class="section-heading">
                {t("experiences.heading")}
              </h2>
            </div>
            <p class="section-lead">{t("experiences.lead")}</p>
          </div>

          <div class="folio-grid">
            <For each={EXPERIENCE_CARDS}>
              {(card, index) => {
                const image = () => siteMedia()[card.slot];
                return (
                  <article
                    class={
                      card.crop === "portrait"
                        ? "folio-item folio-item--portrait"
                        : "folio-item folio-item--landscape"
                    }
                    data-reveal=""
                    data-reveal-delay={String((index() % 2) + 1)}
                  >
                    <div class="folio-item__media">
                      <img
                        class="folio-item__image"
                        src={image().url}
                        srcset={resolveMediaSrcSet(image())}
                        sizes={
                          resolveMediaSrcSet(image()) ? "(max-width: 48rem) 100vw, 48vw" : undefined
                        }
                        width={960}
                        height={720}
                        alt={resolveMediaAlt(image(), locale(), t(card.imageAltKey))}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div class="folio-item__body">
                      <h3 class="folio-item__title">{t(card.titleKey)}</h3>
                      <p class="folio-item__desc">{t(card.descriptionKey)}</p>
                    </div>
                  </article>
                );
              }}
            </For>
          </div>

          <div class="experience-grid__cta" data-reveal="">
            <a class="text-link" href={localizePath("/experiences")}>
              {t("experiences.cta")}
            </a>
          </div>
        </div>
      </section>

      {/* Section 6: Grounded Field Note (Replaces generic self-quote) */}
      <section class="section section--dark" aria-labelledby="home-fieldnote-heading">
        <div class="container">
          <article class="field-note" data-reveal="">
            <div class="field-note__head">
              <span class="eyebrow">{t("fieldNote.eyebrow")}</span>
              <h2 id="home-fieldnote-heading" class="field-note__heading">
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

      {/* Section 7: Iberia Courses & Houses Index */}
      <IberiaDirectory headingId="home-directory-heading" />

      {/* Section 8: How It Works */}
      <ProcessSteps sectionClass="section--subtle" headingId="home-process-heading" />

      {/* Section 9: Private Inquiry */}
      <section class="section section--ruled" aria-labelledby="home-inquiry-heading">
        <div class="container">
          <div class="inquiry-layout" data-reveal="">
            <div class="inquiry-info">
              <div>
                <span class="eyebrow">{t("inquiry.eyebrow")}</span>
                <h2 id="home-inquiry-heading" class="section-heading">
                  {t("inquiry.heading")}
                </h2>
                <p class="section-lead">{t("inquiry.lead")}</p>
              </div>

              <dl class="inquiry-info__list">
                <div class="inquiry-info__item">
                  <dt class="inquiry-info__label">{t("inquiry.detailGroupLabel")}</dt>
                  <dd class="inquiry-info__value">{t("inquiry.detailGroupValue")}</dd>
                </div>
                <div class="inquiry-info__item">
                  <dt class="inquiry-info__label">{t("inquiry.detailSeasonLabel")}</dt>
                  <dd class="inquiry-info__value">{t("inquiry.detailSeasonValue")}</dd>
                </div>
                <div class="inquiry-info__item">
                  <dt class="inquiry-info__label">{t("inquiry.detailConciergeLabel")}</dt>
                  <dd class="inquiry-info__value">{t("inquiry.detailConciergeValue")}</dd>
                </div>
              </dl>
            </div>

            <InquiryForm idPrefix="home-inquiry" />
          </div>
        </div>
      </section>
    </>
  );
}
