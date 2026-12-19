import { createFileRoute } from "@tanstack/solid-router";
import AdminNewJourneyPage from "../../../pages/admin/journeys/AdminNewJourneyPage";

export const Route = createFileRoute("/admin/journeys/new")({
  component: AdminNewJourneyPage,
});
