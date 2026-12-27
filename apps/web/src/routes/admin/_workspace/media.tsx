import { createFileRoute } from "@tanstack/solid-router";
import AdminMediaPage from "../../../pages/admin/AdminMediaPage";

export const Route = createFileRoute("/admin/_workspace/media")({
  component: AdminMediaPage,
});
