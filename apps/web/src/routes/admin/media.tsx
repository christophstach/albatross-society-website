import { createFileRoute } from "@tanstack/solid-router";
import AdminMediaPage from "../../pages/admin/AdminMediaPage";

export const Route = createFileRoute("/admin/media")({
  component: AdminMediaPage,
});
