import { For, Show, createMemo } from "solid-js";
import { JourneyCard } from "../../components/JourneyCard";
import { getLocalizedText } from "../../content/journeys";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";
import { usePublishedJourneys } from "../../lib/journeysStore";
import { buildCanonicalUrl, createTouristTripJsonLd } from "../../lib/seo";

export default function JourneysPage() {
  const { locale, t, localizePath } = useI18n();
  const publishedJourneys = usePublishedJourneys();

  const jsonLd = createMemo(() => {
    const currentLocale = locale();
    const trips = publishedJourneys().map((journey) =>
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
    );

    return {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: t("meta.journeysTitle"),
      numberOfItems: trips.length,
      itemListElement: trips.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item,
      })),
    };
  });

  return (
    <>
      <SeoHead
        title={t("meta.journeysTitle")}
        description={t("meta.journeysDescription")}
        pathname="/journeys"
        jsonLd={jsonLd()}
      />

      <section class="page-hero" aria-labelledby="journeys-page-heading">
        <div class="container">
          <span class="page-hero__eyebrow">{t("journeysPage.collectionEyebrow")}</span>
          <h1 id="journeys-page-heading" class="page-hero__title">
            {t("journeysPage.collectionHeading")}
          </h1>
          <p class="page-hero__lead">{t("journeysPage.collectionLead")}</p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <Show
            when={publishedJourneys().length > 0}
            fallback={<p class="section-lead">{t("journeysPage.emptyState")}</p>}
          >
            <div
              class={
                publishedJourneys().length === 1
                  ? "journey-catalog journey-catalog--single"
                  : "journey-catalog"
              }
            >
              <For each={publishedJourneys()}>
                {(journey, index) => <JourneyCard journey={journey} priority={index() === 0} />}
              </For>
            </div>
          </Show>
        </div>
      </section>

      <section class="section section--subtle" aria-labelledby="journeys-bespoke-heading">
        <div class="container">
          <div class="journey-bespoke">
            <div class="journey-bespoke__content">
              <span class="eyebrow">{t("journeysPage.bespokeEyebrow")}</span>
              <h2 id="journeys-bespoke-heading" class="journey-bespoke__title">
                {t("journeysPage.bespokeHeading")}
              </h2>
              <p class="journey-bespoke__body">{t("journeysPage.bespokeBody")}</p>
            </div>
            <div class="journey-bespoke__actions">
              <a class="btn btn--secondary" href={localizePath("/inquire?journey=bespoke")}>
                {t("journeysPage.bespokeCta")}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
