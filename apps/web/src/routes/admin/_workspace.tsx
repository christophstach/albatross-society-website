import { getRequestEvent, isServer } from "@solidjs/web";
import { Outlet, createFileRoute } from "@tanstack/solid-router";
import { AdminShell } from "../../components/admin/AdminShell";
import { getInitialAdminSession } from "../../lib/admin-session.ts";

export const Route = createFileRoute("/admin/_workspace")({
  component: function AdminWorkspaceRoute() {
    const session = isServer ? getRequestEvent()?.locals.adminUser : getInitialAdminSession();
    return (
      <AdminShell session={session ?? "unavailable"}>
        <Outlet />
      </AdminShell>
    );
  },
});
