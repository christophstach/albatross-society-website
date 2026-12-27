import { createFileRoute } from "@tanstack/solid-router";
import AdminNewJourneyPage from "../../../../pages/admin/journeys/AdminNewJourneyPage";

export const Route = createFileRoute("/admin/_workspace/journeys/new")({
  component: AdminNewJourneyPage,
});
