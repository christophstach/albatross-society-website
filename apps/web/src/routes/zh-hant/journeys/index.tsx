import { createFileRoute } from "@tanstack/solid-router";
import JourneysPage from "../../../pages/journeys/JourneysPage";

export const Route = createFileRoute("/zh-hant/journeys/")({
  component: JourneysPage,
});
