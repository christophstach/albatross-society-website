import { createFileRoute } from "@tanstack/solid-router";
import InquirePage from "../pages/InquirePage";

export const Route = createFileRoute("/inquire")({
  component: InquirePage,
});
