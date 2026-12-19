import { createFileRoute } from "@tanstack/solid-router";
import JourneyDetailPage from "../../../pages/journeys/JourneyDetailPage";

export const Route = createFileRoute("/zh-hant/journeys/$slug")({
  component: function ZhHantJourneySlugRoute() {
    const params = Route.useParams();
    return <JourneyDetailPage slug={params().slug} />;
  },
});
