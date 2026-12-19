import { createFileRoute } from "@tanstack/solid-router";
import PrivacyPage from "../../pages/PrivacyPage";

export const Route = createFileRoute("/zh-hant/privacy")({
  component: PrivacyPage,
});
