import { createFileRoute } from "@tanstack/solid-router";
import JourneysPage from "../../../pages/journeys/JourneysPage";

export const Route = createFileRoute("/zh-hans/journeys/")({
  component: JourneysPage,
});
