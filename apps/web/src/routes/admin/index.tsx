import { createFileRoute } from "@tanstack/solid-router";
import AdminDashboardPage from "../../pages/admin/AdminDashboardPage";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboardPage,
});
