import { createFileRoute } from "@tanstack/solid-router";
import AdminLoginPage from "../../pages/admin/AdminLoginPage";

export const Route = createFileRoute("/admin/login")({
  component: AdminLoginPage,
});
