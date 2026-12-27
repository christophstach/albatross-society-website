import { createFileRoute } from "@tanstack/solid-router";
import AdminDashboardPage from "../../../pages/admin/AdminDashboardPage";

export const Route = createFileRoute("/admin/_workspace/")({
  component: AdminDashboardPage,
});
