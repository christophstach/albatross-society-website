import { For, Show, createMemo } from "solid-js";
import { JourneyCard } from "../components/JourneyCard";
import { RouteMap } from "../components/RouteMap";
import { ACROSS_IBERIA_JOURNEY, getLocalizedText } from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
import { useI18n } from "../i18n";
import { SeoHead } from "../lib/SeoHead";
import { useJourneys } from "../lib/journeysStore";
import {
  buildCanonicalUrl,
  createOrganizationJsonLd,
  createTouristTripJsonLd,
  createWebSiteJsonLd,
} from "../lib/seo";
import { resolveMediaAlt, useSiteMedia } from "../lib/siteMediaStore";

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

      {/* Section 1: Calm Full-Bleed Hero (Headline + 1 Sentence + 1 CTA) */}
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
            <h1 id="home-hero-heading" class="hero__title">
              {t("hero.title")}
            </h1>
            <p class="hero__subtitle">{t("hero.subtitle")}</p>

            <div class="hero__actions">
              <a class="btn btn--primary" href={localizePath("/journeys")}>
                {t("hero.primaryCta")}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Asymmetric Editorial Statement */}
      <section class="section" aria-labelledby="home-approach-heading">
        <div class="container">
          <div class="approach">
            <h2 id="home-approach-heading" class="section-heading">
              {t("approach.heading")}
            </h2>
            <div class="approach__body">
              <p class="approach__lead">{t("approach.lead")}</p>
              <p>{t("approach.body")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: The Iberian Route & Interactive Map */}
      <section class="section section--subtle" aria-labelledby="home-route-heading">
        <div class="container">
          <Show
            when={featuredJourneys().length === 1}
            fallback={
              <>
                <div class="home-section-head">
                  <h2 id="home-route-heading" class="section-heading">
                    {t("journeysPage.collectionHeading")}
                  </h2>
                  <a class="text-link" href={localizePath("/journeys")}>
                    {t("journeysPage.backToJourneys")}
                  </a>
                </div>
                <div class="journey-catalog">
                  <For each={featuredJourneys()}>
                    {(journey) => <JourneyCard journey={journey} />}
                  </For>
                </div>
              </>
            }
          >
            <div class="home-section-head">
              <h2 id="home-route-heading" class="section-heading">
                {getLocalizedText(singleJourney().mapHeading, locale())}
              </h2>
              <a class="text-link" href={localizePath(`/journeys/${singleJourney().slug}`)}>
                {t("journeysPage.viewJourneyCta")}
              </a>
            </div>
            <RouteMap journey={singleJourney()} />
          </Show>
        </div>
      </section>

      {/* Section 4: Golf & Companions — Clean Two-Column Contrast Band */}
      <section class="section section--dark" aria-labelledby="home-companions-heading">
        <div class="container">
          <div class="split-feature">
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
              <h2 id="home-companions-heading" class="section-heading">
                {t("differentWay.heading")}
              </h2>
              <div class="split-feature__body">
                <p>{t("differentWay.paragraph1")}</p>
              </div>
              <div class="split-feature__cta">
                <a class="btn btn--ghost-light" href={localizePath("/experiences")}>
                  {t("experiences.cta")}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Asymmetric Closing Invitation (Full Inquiry Form Lives on /inquire) */}
      <section class="section" aria-labelledby="home-inquiry-heading">
        <div class="container">
          <div class="home-closing">
            <div class="home-closing__copy">
              <h2 id="home-inquiry-heading" class="home-closing__heading">
                {t("inquiry.heading")}
              </h2>
              <p class="home-closing__lead">{t("inquiry.lead")}</p>
            </div>
            <div class="home-closing__actions">
              <a class="btn btn--primary" href={localizePath("/inquire")}>
                {t("nav.exploreCta")}
              </a>
              <a
                class="text-link home-closing__email"
                href={`mailto:${t("concierge.email.value")}`}
                translate="no"
              >
                {t("concierge.email.value")}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
