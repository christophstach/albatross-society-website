import { inquiryQuery } from "../inquiry-link.ts";
import type { ApiFailure } from "./request.ts";

/** Says why an admin action failed, for example `load inquiries`. */
export function describeAdminFailure(failure: ApiFailure, action: string): string {
  if (failure.name === "Unauthorized") {
    return "Your session has expired. Sign in again to continue.";
  }
  if (failure.name === "Malformed") {
    return "The server sent an unexpected response. Reload the page to see the current state.";
  }
  if (failure.name === "Unreachable") return `Unable to ${action}.`;
  return failure.message ?? `Failed to ${action} (HTTP ${failure.status}).`;
}

/** Keeps the linked inquiry, so it opens after signing in. */
export function returnToSignIn(): void {
  window.location.replace("/admin/login" + inquiryQuery(window.location.search));
}
