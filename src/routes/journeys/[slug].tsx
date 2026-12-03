import { useInRouter, useParams } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { Show, createEffect, createMemo, createSignal } from "solid-js";
import { JourneyDetail } from "../../components/JourneyDetail";
import { JOURNEYS, getLocalizedText, type Journey } from "../../content/journeys";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";
import { buildCanonicalUrl, createTouristTripJsonLd } from "../../lib/seo";
import NotFoundPage from "../[...404]";

export interface JourneyDetailPageProps {
  readonly slug?: string;
}

export default function JourneyDetailPage(props: JourneyDetailPageProps) {
  const { locale, t, localizePath } = useI18n();
  const inRouter = useInRouter();
  const params = inRouter ? useParams<{ slug?: string }>() : undefined;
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

  const journey = createMemo(() => {
    const slug = props.slug ?? params?.slug;
    if (!slug) {
      return undefined;
    }
    return journeys().find((item) => item.slug === slug);
  });

  return (
    <Show when={journey()} fallback={<NotFoundPage />}>
      {(activeJourney) => {
        const jsonLd = createMemo(() => {
          const current = activeJourney();
          const currentLocale = locale();
          return createTouristTripJsonLd({
            name: getLocalizedText(current.title, currentLocale),
            description: getLocalizedText(current.metaDescription, currentLocale),
            url: buildCanonicalUrl(localizePath(`/journeys/${current.slug}`)),
            inLanguage: currentLocale,
            touristType: current.touristTypes,
            itinerary: current.stops.map((stop) => ({
              name: getLocalizedText(stop.title, currentLocale),
              description: getLocalizedText(stop.summary, currentLocale),
            })),
            provider: {
              type: "TravelAgency",
              name: t("meta.siteName"),
            },
          });
        });

        return (
          <>
            <SeoHead
              title={getLocalizedText(activeJourney().metaTitle, locale())}
              description={getLocalizedText(activeJourney().metaDescription, locale())}
              pathname={`/journeys/${activeJourney().slug}`}
              jsonLd={jsonLd()}
            />
            <JourneyDetail journey={activeJourney()} />
          </>
        );
      }}
    </Show>
  );
}
