import { createFileRoute } from "@tanstack/solid-router";
import AboutPage from "../../pages/AboutPage";

export const Route = createFileRoute("/zh-hant/about")({
  component: AboutPage,
});
