import { createFileRoute } from "@tanstack/solid-router";
import AdminEditJourneyPage from "../../../pages/admin/journeys/AdminEditJourneyPage";

export const Route = createFileRoute("/admin/journeys/$slug")({
  component: function AdminEditJourneyRoute() {
    const params = Route.useParams();
    return <AdminEditJourneyPage slug={params().slug} />;
  },
});
