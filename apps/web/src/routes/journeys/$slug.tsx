import { createFileRoute } from "@tanstack/solid-router";
import JourneyDetailPage from "../../pages/journeys/JourneyDetailPage";

export const Route = createFileRoute("/journeys/$slug")({
  component: function JourneySlugRoute() {
    const params = Route.useParams();
    return <JourneyDetailPage slug={params().slug} />;
  },
});
