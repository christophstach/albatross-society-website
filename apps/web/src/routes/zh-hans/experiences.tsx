import { createFileRoute } from "@tanstack/solid-router";
import ExperiencesPage from "../../pages/ExperiencesPage";

export const Route = createFileRoute("/zh-hans/experiences")({
  component: ExperiencesPage,
});
