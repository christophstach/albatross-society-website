import { For, createMemo } from "solid-js";
import { IberiaRouteMap } from "../components/IberiaRouteMap";
import { useI18n, type TranslationKey } from "../i18n";
import { SeoHead } from "../lib/SeoHead";
import { createTouristTripJsonLd } from "../lib/seo";

interface ItineraryStopKeys {
  readonly id: string;
  readonly numberKey: TranslationKey;
  readonly regionKey: TranslationKey;
  readonly titleKey: TranslationKey;
  readonly summaryKey: TranslationKey;
  readonly golfKey: TranslationKey;
  readonly cultureKey: TranslationKey;
  readonly stayKey: TranslationKey;
}

const ITINERARY_STOPS: readonly ItineraryStopKeys[] = [
  {
    id: "lisbon",
    numberKey: "acrossIberia.stops.lisbon.number",
    regionKey: "acrossIberia.stops.lisbon.region",
    titleKey: "acrossIberia.stops.lisbon.title",
    summaryKey: "acrossIberia.stops.lisbon.summary",
    golfKey: "acrossIberia.stops.lisbon.golf",
    cultureKey: "acrossIberia.stops.lisbon.culture",
    stayKey: "acrossIberia.stops.lisbon.stay",
  },
  {
    id: "algarve",
    numberKey: "acrossIberia.stops.algarve.number",
    regionKey: "acrossIberia.stops.algarve.region",
    titleKey: "acrossIberia.stops.algarve.title",
    summaryKey: "acrossIberia.stops.algarve.summary",
    golfKey: "acrossIberia.stops.algarve.golf",
    cultureKey: "acrossIberia.stops.algarve.culture",
    stayKey: "acrossIberia.stops.algarve.stay",
  },
  {
    id: "andalusia",
    numberKey: "acrossIberia.stops.andalusia.number",
    regionKey: "acrossIberia.stops.andalusia.region",
    titleKey: "acrossIberia.stops.andalusia.title",
    summaryKey: "acrossIberia.stops.andalusia.summary",
    golfKey: "acrossIberia.stops.andalusia.golf",
    cultureKey: "acrossIberia.stops.andalusia.culture",
    stayKey: "acrossIberia.stops.andalusia.stay",
  },
  {
    id: "valencia",
    numberKey: "acrossIberia.stops.valencia.number",
    regionKey: "acrossIberia.stops.valencia.region",
    titleKey: "acrossIberia.stops.valencia.title",
    summaryKey: "acrossIberia.stops.valencia.summary",
    golfKey: "acrossIberia.stops.valencia.golf",
    cultureKey: "acrossIberia.stops.valencia.culture",
    stayKey: "acrossIberia.stops.valencia.stay",
  },
];

interface InclusionItemKeys {
  readonly id: string;
  readonly titleKey: TranslationKey;
  readonly bodyKey: TranslationKey;
}

const INCLUSIONS: readonly InclusionItemKeys[] = [
  {
    id: "access",
    titleKey: "journeysPage.inclusions.access.title",
    bodyKey: "journeysPage.inclusions.access.body",
  },
  {
    id: "parallel",
    titleKey: "journeysPage.inclusions.parallel.title",
    bodyKey: "journeysPage.inclusions.parallel.body",
  },
  {
    id: "stays",
    titleKey: "journeysPage.inclusions.stays.title",
    bodyKey: "journeysPage.inclusions.stays.body",
  },
  {
    id: "transfers",
    titleKey: "journeysPage.inclusions.transfers.title",
    bodyKey: "journeysPage.inclusions.transfers.body",
  },
];

export default function JourneysPage() {
  const { locale, t, localizePath } = useI18n();

  const jsonLd = createMemo(() =>
    createTouristTripJsonLd({
      name: t("journeysPage.heading"),
      description: t("meta.journeysDescription"),
      inLanguage: locale(),
      touristType: ["Golfers", "Cultural Travelers", "Luxury Travelers"],
      itinerary: ITINERARY_STOPS.map((stop) => ({
        name: t(stop.titleKey),
        description: t(stop.summaryKey),
      })),
      provider: {
        type: "TravelAgency",
        name: t("meta.siteName"),
      },
    }),
  );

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
          <span class="page-hero__eyebrow">{t("journeysPage.eyebrow")}</span>
          <h1 id="journeys-page-heading" class="page-hero__title">
            {t("journeysPage.heading")}
          </h1>
          <p class="page-hero__lead">{t("journeysPage.lead")}</p>
        </div>
      </section>

      <section class="section" aria-labelledby="journeys-map-heading">
        <div class="container">
          <span class="eyebrow">{t("acrossIberia.eyebrow")}</span>
          <h2 id="journeys-map-heading" class="section-heading">
            {t("acrossIberia.heading")}
          </h2>
          <p class="section-lead">{t("acrossIberia.intro")}</p>
          <hr class="divider-ornament" aria-hidden="true" />
          <IberiaRouteMap />
        </div>
      </section>

      <section class="section section--subtle" aria-labelledby="journeys-itinerary-heading">
        <div class="container">
          <h2 id="journeys-itinerary-heading" class="section-heading">
            {t("journeysPage.itineraryHeading")}
          </h2>

          <div class="itinerary-list">
            <For each={ITINERARY_STOPS}>
              {(stop) => (
                <article class="itinerary-card">
                  <div class="itinerary-card__meta">
                    {`${t(stop.numberKey)} · ${t(stop.regionKey)}`}
                  </div>
                  <h3 class="itinerary-card__title">{t(stop.titleKey)}</h3>
                  <p class="itinerary-card__desc">{t(stop.summaryKey)}</p>
                  <dl class="itinerary-card__details">
                    <div>
                      <dt class="inquiry-info__label">{t("acrossIberia.golfLabel")}</dt>
                      <dd class="inquiry-info__value">{t(stop.golfKey)}</dd>
                    </div>
                    <div>
                      <dt class="inquiry-info__label">{t("acrossIberia.cultureLabel")}</dt>
                      <dd class="inquiry-info__value">{t(stop.cultureKey)}</dd>
                    </div>
                    <div>
                      <dt class="inquiry-info__label">{t("acrossIberia.stayLabel")}</dt>
                      <dd class="inquiry-info__value">{t(stop.stayKey)}</dd>
                    </div>
                  </dl>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <section class="section" aria-labelledby="journeys-inclusions-heading">
        <div class="container">
          <h2 id="journeys-inclusions-heading" class="section-heading">
            {t("journeysPage.inclusionsHeading")}
          </h2>

          <div class="inclusions-grid">
            <For each={INCLUSIONS}>
              {(item) => (
                <article class="inclusion-card">
                  <h3>{t(item.titleKey)}</h3>
                  <p class="experience-card__desc">{t(item.bodyKey)}</p>
                </article>
              )}
            </For>
          </div>
        </div>
      </section>

      <section class="section section--dark" aria-labelledby="journeys-cta-heading">
        <div class="container container--narrow">
          <h2 id="journeys-cta-heading" class="section-heading">
            {t("journeysPage.ctaHeading")}
          </h2>
          <p class="section-lead">{t("journeysPage.ctaBody")}</p>
          <div style={{ "margin-block-start": "var(--space-8)" }}>
            <a class="btn btn--primary" href={localizePath("/inquire")}>
              {t("journeysPage.ctaButton")}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
