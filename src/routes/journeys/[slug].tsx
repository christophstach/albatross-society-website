import { useInRouter, useParams } from "@solidjs/router";
import { Show, createMemo } from "solid-js";
import { JourneyDetail } from "../../components/JourneyDetail";
import { ACROSS_IBERIA_JOURNEY, getLocalizedText } from "../../content/journeys";
import { useI18n } from "../../i18n";
import { SeoHead } from "../../lib/SeoHead";
import { useJourneys } from "../../lib/journeysStore";
import { buildCanonicalUrl, createTouristTripJsonLd } from "../../lib/seo";
import { resolveMediaAlt } from "../../lib/siteMediaStore";
import NotFoundPage from "../[...404]";

export interface JourneyDetailPageProps {
  readonly slug?: string;
}

export default function JourneyDetailPage(props: JourneyDetailPageProps) {
  const { locale, t, localizePath } = useI18n();
  const inRouter = useInRouter();
  const params = inRouter ? useParams<{ slug?: string }>() : undefined;
  const journeys = useJourneys();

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
        // Older databases contain the original seed copy. Keep editorial overrides.
        const metadata = (field: "metaTitle" | "metaDescription") => {
          const current = activeJourney();
          const value = getLocalizedText(current[field], locale());
          if (
            current.slug === ACROSS_IBERIA_JOURNEY.slug &&
            value === getLocalizedText(ACROSS_IBERIA_JOURNEY[field], locale())
          ) {
            return field === "metaTitle" ? t("meta.iberiaTitle") : t("meta.iberiaDescription");
          }
          return value;
        };
        const jsonLd = createMemo(() => {
          const current = activeJourney();
          const currentLocale = locale();
          return createTouristTripJsonLd({
            name: getLocalizedText(current.title, currentLocale),
            description: metadata("metaDescription"),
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

        const coverImageUrl = () => activeJourney().coverImage?.url?.trim() || undefined;
        const coverImageAlt = () =>
          coverImageUrl()
            ? resolveMediaAlt(
                activeJourney().coverImage,
                locale(),
                getLocalizedText(activeJourney().title, locale()),
              )
            : undefined;

        return (
          <>
            <SeoHead
              noIndex={activeJourney().status !== "published"}
              title={metadata("metaTitle")}
              description={metadata("metaDescription")}
              pathname={`/journeys/${activeJourney().slug}`}
              ogImage={coverImageUrl()}
              ogImageAlt={coverImageAlt()}
              jsonLd={jsonLd()}
            />
            <JourneyDetail journey={activeJourney()} />
          </>
        );
      }}
    </Show>
  );
}
