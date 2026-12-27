import { createFileRoute } from "@tanstack/solid-router";
import AdminInquiriesPage from "../../../pages/admin/AdminInquiriesPage";

export const Route = createFileRoute("/admin/_workspace/inquiries")({
  component: AdminInquiriesPage,
});
