import { For, Show, createMemo } from "solid-js";
import { InquiryForm } from "../components/InquiryForm";
import { JourneyCard } from "../components/JourneyCard";
import { RouteMap } from "../components/RouteMap";
import { ACROSS_IBERIA_JOURNEY, getLocalizedText } from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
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

interface PrincipleItem {
  readonly id: string;
  readonly titleKey: TranslationKey;
  readonly bodyKey: TranslationKey;
}

const HOME_PRINCIPLES: readonly PrincipleItem[] = [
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

interface HighlightItem {
  readonly id: string;
  readonly titleKey: TranslationKey;
  readonly bodyKey: TranslationKey;
}

const HOME_HIGHLIGHTS: readonly HighlightItem[] = [
  {
    id: "golf",
    titleKey: "experiences.items.golf.title",
    bodyKey: "experiences.items.golf.description",
  },
  {
    id: "companions",
    titleKey: "experiences.items.destinations.title",
    bodyKey: "experiences.items.destinations.description",
  },
  {
    id: "stays",
    titleKey: "experiences.items.stays.title",
    bodyKey: "experiences.items.stays.description",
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

  const experienceImage = createMemo(() => siteMedia()["home.pillar.golf"]);
  const experienceAlt = createMemo(() =>
    resolveMediaAlt(experienceImage(), locale(), t("experiences.items.golf.imageAlt")),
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

      {/* Section 1: Calm Full-Bleed Hero */}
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

      {/* Section 2: Short Statement + Three Concrete Principles */}
      <section class="section" aria-labelledby="home-approach-heading">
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

          <div class="values-grid" data-reveal="">
            <For each={HOME_PRINCIPLES}>
              {(item) => (
                <article class="value-card">
                  <h3 class="value-card__title">{t(item.titleKey)}</h3>
                  <p class="experience-card__desc">{t(item.bodyKey)}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      {/* Section 3: Centerpiece — Across Iberia Route & Map */}
      <section class="section section--subtle" aria-labelledby="home-route-heading">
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

      {/* Section 4: Golf & Non-Golfing Companions (Warm Deep-Pine Contrast Band) */}
      <section class="section section--dark" aria-labelledby="home-companions-heading">
        <div class="container">
          <div class="split-feature" data-reveal="">
            <figure class="split-feature__media">
              <img
                class="split-feature__image home-experience-image"
                src={experienceImage().url}
                srcset={resolveMediaSrcSet(experienceImage())}
                sizes={
                  resolveMediaSrcSet(experienceImage())
                    ? "(max-width: 64rem) 100vw, 50vw"
                    : undefined
                }
                width={960}
                height={640}
                alt={experienceAlt()}
                loading="lazy"
                decoding="async"
              />
            </figure>

            <div class="split-feature__content">
              <span class="eyebrow">{t("differentWay.eyebrow")}</span>
              <h2 id="home-companions-heading" class="section-heading">
                {t("differentWay.heading")}
              </h2>
              <div class="split-feature__body">
                <p>{t("differentWay.paragraph1")}</p>
                <p>{t("differentWay.paragraph2")}</p>
              </div>
              <div class="split-feature__cta">
                <a class="btn btn--ghost-light" href={localizePath("/experiences")}>
                  {t("experiences.cta")}
                </a>
              </div>
            </div>
          </div>

          <div class="highlights-strip" data-reveal="">
            <For each={HOME_HIGHLIGHTS}>
              {(item) => (
                <article class="highlights-strip__item">
                  <h3 class="highlights-strip__title">{t(item.titleKey)}</h3>
                  <p class="highlights-strip__body">{t(item.bodyKey)}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      {/* Section 5: Direct Private Inquiry */}
      <section class="section" aria-labelledby="home-inquiry-heading">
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
