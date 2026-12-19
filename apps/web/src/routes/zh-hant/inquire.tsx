import { createFileRoute } from "@tanstack/solid-router";
import InquirePage from "../../pages/InquirePage";

export const Route = createFileRoute("/zh-hant/inquire")({
  component: InquirePage,
});
