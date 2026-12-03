import { isServer } from "@solidjs/web";
import { For, createEffect, createMemo, createSignal } from "solid-js";
import { JourneyCard } from "../../components/JourneyCard";
import { getLocalizedText, getPublishedJourneys, type Journey } from "../../content/journeys";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";
import { buildCanonicalUrl, createTouristTripJsonLd } from "../../lib/seo";

export default function JourneysPage() {
  const { locale, t, localizePath } = useI18n();
  const [publishedJourneys, setPublishedJourneys] =
    createSignal<readonly Journey[]>(getPublishedJourneys());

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
            const livePublished = payload.journeys.filter((item) => item.status === "published");
            if (livePublished.length > 0) {
              setPublishedJourneys(livePublished);
            }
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

    return trips.length === 1 ? trips[0] : trips;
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

      <section class="section" aria-label={t("journeysPage.collectionHeading")}>
        <div class="container">
          <div
            class={
              publishedJourneys().length === 1
                ? "journey-catalog journey-catalog--single"
                : "journey-catalog"
            }
          >
            <For each={publishedJourneys()}>{(journey) => <JourneyCard journey={journey} />}</For>
          </div>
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
