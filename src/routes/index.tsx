import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import { JourneyCard } from "../components/JourneyCard";
import { InquiryForm } from "../components/InquiryForm";
import { RouteMap } from "../components/RouteMap";
import {
  ACROSS_IBERIA_JOURNEY,
  JOURNEYS,
  getLocalizedText,
  type Journey,
} from "../content/journeys";
import { useI18n, type TranslationKey } from "../i18n";
import { SeoHead } from "../lib/SeoHead";
import {
  buildCanonicalUrl,
  createOrganizationJsonLd,
  createTouristTripJsonLd,
  createWebSiteJsonLd,
} from "../lib/seo";

interface ExperienceCardData {
  readonly id: string;
  readonly imageSrc: string;
  readonly imageSrcSet: string;
  readonly numberKey: TranslationKey;
  readonly titleKey: TranslationKey;
  readonly descriptionKey: TranslationKey;
  readonly imageAltKey: TranslationKey;
}

const EXPERIENCE_CARDS: readonly ExperienceCardData[] = [
  {
    id: "golf",
    imageSrc: "/images/iberia-fairway-morning.webp",
    imageSrcSet:
      "/images/iberia-fairway-morning-sm.webp 640w, /images/iberia-fairway-morning.webp 960w",
    numberKey: "experiences.items.golf.number",
    titleKey: "experiences.items.golf.title",
    descriptionKey: "experiences.items.golf.description",
    imageAltKey: "experiences.items.golf.imageAlt",
  },
  {
    id: "destinations",
    imageSrc: "/images/iberia-culture-valencia.webp",
    imageSrcSet:
      "/images/iberia-culture-valencia-sm.webp 640w, /images/iberia-culture-valencia.webp 960w",
    numberKey: "experiences.items.destinations.number",
    titleKey: "experiences.items.destinations.title",
    descriptionKey: "experiences.items.destinations.description",
    imageAltKey: "experiences.items.destinations.imageAlt",
  },
  {
    id: "gastronomy",
    imageSrc: "/images/iberia-gastronomy-wine.webp",
    imageSrcSet:
      "/images/iberia-gastronomy-wine-sm.webp 640w, /images/iberia-gastronomy-wine.webp 960w",
    numberKey: "experiences.items.gastronomy.number",
    titleKey: "experiences.items.gastronomy.title",
    descriptionKey: "experiences.items.gastronomy.description",
    imageAltKey: "experiences.items.gastronomy.imageAlt",
  },
  {
    id: "stays",
    imageSrc: "/images/iberia-boutique-estate.webp",
    imageSrcSet:
      "/images/iberia-boutique-estate-sm.webp 640w, /images/iberia-boutique-estate.webp 960w",
    numberKey: "experiences.items.stays.number",
    titleKey: "experiences.items.stays.title",
    descriptionKey: "experiences.items.stays.description",
    imageAltKey: "experiences.items.stays.imageAlt",
  },
];

export default function HomePage() {
  const { locale, t, localizePath } = useI18n();
  const [journeys, setJourneys] = createSignal<readonly Journey[]>(JOURNEYS);

  createEffect(
    () => (isServer ? null : true),
    (ready) => {
      if (!ready || typeof window === "undefined" || typeof fetch !== "function") {
        return;
      }

      const controller = new AbortController();
      void (async () => {
        try {
          const response = await fetch("/api/journeys", {
            headers: { Accept: "application/json" },
            signal: controller.signal,
          });
          if (!response.ok || controller.signal.aborted) {
            return;
          }
          const payload = (await response.json()) as { journeys?: Journey[] };
          if (Array.isArray(payload.journeys) && payload.journeys.length > 0) {
            setJourneys(payload.journeys);
          }
        } catch {
          // Keep static fallback journeys when offline or in unit tests.
        }
      })();

      return () => {
        controller.abort();
      };
    },
  );

  const featuredJourneys = createMemo(() => {
    const all = journeys();
    const published = all.filter((item) => item.status === "published");
    const featured = published.filter((item) => item.featured);
    if (featured.length > 0) return featured;
    if (published.length > 0) return published;
    return [ACROSS_IBERIA_JOURNEY];
  });

  const singleJourney = createMemo(() => featuredJourneys()[0] ?? ACROSS_IBERIA_JOURNEY);

  const jsonLd = createMemo(() => {
    const currentLocale = locale();
    return [
      createOrganizationJsonLd({
        type: "TravelAgency",
        name: t("meta.siteName"),
        description: t("meta.homeDescription"),
      }),
      createWebSiteJsonLd({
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
        ogImage="/images/hero-iberia-golf.jpg"
        ogImageAlt={t("hero.imageAlt")}
        jsonLd={jsonLd()}
      />

      {/* Section 1: Full-Bleed Editorial Hero */}
      <section class="hero" aria-labelledby="home-hero-heading">
        <div class="hero__media">
          <img
            class="hero__image"
            src="/images/hero-iberia-golf.webp"
            srcset="/images/hero-iberia-golf-mobile.webp 800w, /images/hero-iberia-golf.webp 1600w"
            sizes="100vw"
            width={1600}
            height={900}
            alt={t("hero.imageAlt")}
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

      {/* Section 2: Our Approach */}
      <section class="section" aria-labelledby="home-approach-heading">
        <div class="container">
          <div class="approach" data-reveal="">
            <div>
              <span class="eyebrow">{t("approach.eyebrow")}</span>
              <h2 id="home-approach-heading" class="section-heading">
                {t("approach.heading")}
              </h2>
              <hr class="divider-ornament" aria-hidden="true" />
            </div>

            <div class="approach__body">
              <p class="approach__lead">{t("approach.lead")}</p>
              <p>{t("approach.body")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: A Different Way to Experience Iberia */}
      <section class="section section--subtle" aria-labelledby="home-different-heading">
        <div class="container">
          <div class="split-feature" data-reveal="">
            <figure class="split-feature__media">
              <img
                class="split-feature__image"
                src="/images/iberia-boutique-estate.webp"
                srcset="/images/iberia-boutique-estate-sm.webp 640w, /images/iberia-boutique-estate.webp 960w"
                sizes="(max-width: 64rem) 100vw, 50vw"
                width={960}
                height={720}
                alt={t("differentWay.imageAlt")}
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
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Featured Journey(s) */}
      <section class="section" aria-labelledby="home-route-heading">
        <div class="container" data-reveal="">
          <Show
            when={featuredJourneys().length === 1}
            fallback={
              <>
                <span class="eyebrow">{t("journeysPage.collectionEyebrow")}</span>
                <h2 id="home-route-heading" class="section-heading">
                  {t("journeysPage.collectionHeading")}
                </h2>
                <p class="section-lead">{t("journeysPage.collectionLead")}</p>
                <hr class="divider-ornament" aria-hidden="true" />
                <div class="journey-catalog">
                  <For each={featuredJourneys()}>
                    {(journey) => <JourneyCard journey={journey} />}
                  </For>
                </div>
                <div class="experience-grid__cta">
                  <a class="btn btn--secondary" href={localizePath("/journeys")}>
                    {t("journeysPage.backToJourneys")}
                  </a>
                </div>
              </>
            }
          >
            <span class="eyebrow">{getLocalizedText(singleJourney().mapEyebrow, locale())}</span>
            <h2 id="home-route-heading" class="section-heading">
              {getLocalizedText(singleJourney().mapHeading, locale())}
            </h2>
            <p class="section-lead">{getLocalizedText(singleJourney().mapIntro, locale())}</p>
            <hr class="divider-ornament" aria-hidden="true" />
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

      {/* Section 5: Signature Experiences */}
      <section class="section section--dark" aria-labelledby="home-experiences-heading">
        <div class="container">
          <div data-reveal="">
            <span class="eyebrow">{t("experiences.eyebrow")}</span>
            <h2 id="home-experiences-heading" class="section-heading">
              {t("experiences.heading")}
            </h2>
            <p class="section-lead">{t("experiences.lead")}</p>
          </div>

          <div class="experience-grid">
            <For each={EXPERIENCE_CARDS}>
              {(card, index) => (
                <article
                  class="experience-card"
                  data-reveal=""
                  data-reveal-delay={String((index() % 4) + 1)}
                >
                  <div class="experience-card__media">
                    <img
                      class="experience-card__image"
                      src={card.imageSrc}
                      srcset={card.imageSrcSet}
                      sizes="(max-width: 48rem) 100vw, 25vw"
                      width={960}
                      height={720}
                      alt={t(card.imageAltKey)}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div class="experience-card__body">
                    <span class="experience-card__number">{t(card.numberKey)}</span>
                    <h3 class="experience-card__title" style={{ color: "var(--color-text)" }}>
                      {t(card.titleKey)}
                    </h3>
                    <p class="experience-card__desc">{t(card.descriptionKey)}</p>
                  </div>
                </article>
              )}
            </For>
          </div>

          <div class="experience-grid__cta" data-reveal="">
            <a class="btn btn--ghost-light" href={localizePath("/experiences")}>
              {t("experiences.cta")}
            </a>
          </div>
        </div>
      </section>

      {/* Section 6: Atmospheric Quote Band */}
      <section class="section section--stone" aria-label={t("quote.attribution")}>
        <div class="container">
          <figure class="quote-band" data-reveal="">
            <hr class="divider-ornament" aria-hidden="true" />
            <blockquote class="quote-band__text">
              <p>{t("quote.statement")}</p>
            </blockquote>
            <figcaption class="quote-band__sub">{t("quote.attribution")}</figcaption>
          </figure>
        </div>
      </section>

      {/* Section 7: Private Inquiry */}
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
