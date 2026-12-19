import { createFileRoute } from "@tanstack/solid-router";
import JourneyDetailPage from "../../../pages/journeys/JourneyDetailPage";

export const Route = createFileRoute("/zh-hans/journeys/$slug")({
  component: function ZhHansJourneySlugRoute() {
    const params = Route.useParams();
    return <JourneyDetailPage slug={params().slug} />;
  },
});
