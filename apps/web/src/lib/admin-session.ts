import { AdminUserSchema, type AdminUser } from "@albatross/contracts/schemas";
import * as Schema from "effect/Schema";
import { adminApi } from "./api/admin.ts";

/** `refused` means that the browser is already on its way to sign-in. */
export type AdminSession = AdminUser | "refused" | "unavailable";

const isAdminUser = Schema.is(AdminUserSchema);

/** The administrator that the server confirmed for this document. */
function readEmbeddedAdmin(): AdminUser | undefined {
  const serialized = document.getElementById("admin-user")?.textContent;
  if (!serialized) return undefined;
  try {
    const user: unknown = JSON.parse(serialized);
    return isAdminUser(user) ? user : undefined;
  } catch {
    return undefined;
  }
}

/** Asks the API about the session, and leaves for sign-in when it is refused. */
export async function checkAdminSession(signal: AbortSignal): Promise<AdminSession> {
  const result = await adminApi.getCurrentAdmin(signal);
  if (result.ok) return result.data.user;
  if (signal.aborted) return "unavailable";
  // The API client has already opened sign-in.
  if (result.failure.name === "Unauthorized") return "refused";
  if (result.failure.name !== "Forbidden") return "unavailable";
  window.location.replace("/admin/login?error=unauthorized");
  return "refused";
}

let recovered: AdminSession | undefined;

/**
 * Runs before hydration. When the embedded administrator is unreadable, this asks the API, so the
 * browser can start with the one that the server rendered.
 */
export async function recoverUnreadableAdmin(): Promise<void> {
  if (!readEmbeddedAdmin()) recovered = await checkAdminSession(new AbortController().signal);
}

/** The session that an admin page starts with in the browser. */
export function getInitialAdminSession(): AdminSession | undefined {
  return readEmbeddedAdmin() ?? recovered;
}

export function resetAdminSessionForTests(): void {
  recovered = undefined;
}
