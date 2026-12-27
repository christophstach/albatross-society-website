/**
 * The address of every operation. Both `api.ts` and the browser client read it, so an address
 * exists once. It is separate from the schemas because public pages cannot afford their runtime.
 */
export const OPERATIONS = {
  listPublicJourneys: { method: "GET", path: "/api/journeys" },
  getPublicSiteMedia: { method: "GET", path: "/api/site-media" },
  getMedia: { method: "GET", path: "/api/media/:key" },
  createInquiry: { method: "POST", path: "/api/inquiries" },

  getCurrentAdmin: { method: "GET", path: "/api/auth/me" },
  signInWithGoogle: { method: "POST", path: "/api/auth/sign-in/google" },
  googleCallback: { method: "GET", path: "/api/auth/callback/google" },
  logout: { method: "POST", path: "/api/auth/logout" },

  listInquiries: { method: "GET", path: "/api/admin/inquiries" },
  updateInquiry: { method: "PATCH", path: "/api/admin/inquiries/:id" },
  deleteInquiry: { method: "DELETE", path: "/api/admin/inquiries/:id" },
  listJourneys: { method: "GET", path: "/api/admin/journeys" },
  createJourney: { method: "POST", path: "/api/admin/journeys" },
  getJourney: { method: "GET", path: "/api/admin/journeys/:slug" },
  updateJourney: { method: "PUT", path: "/api/admin/journeys/:slug" },
  deleteJourney: { method: "DELETE", path: "/api/admin/journeys/:slug" },
  listMedia: { method: "GET", path: "/api/admin/media" },
  uploadMedia: { method: "POST", path: "/api/admin/media" },
  deleteMedia: { method: "DELETE", path: "/api/admin/media/:key" },
  listSiteMedia: { method: "GET", path: "/api/admin/site-media" },
  updateSiteMedia: { method: "PUT", path: "/api/admin/site-media/:slot" },
  resetSiteMedia: { method: "DELETE", path: "/api/admin/site-media/:slot" },
} as const;

export type OperationName = keyof typeof OPERATIONS;

/** Callers recognize a failure by its status, because the body only holds a message. */
export const FAILURE_STATUS = {
  InvalidInput: 400,
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  Conflict: 409,
  PayloadTooLarge: 413,
  RateLimited: 429,
  ServiceUnavailable: 503,
} as const;

export type FailureName = keyof typeof FAILURE_STATUS;

const FAILURE_NAMES: readonly FailureName[] = [
  "InvalidInput",
  "Unauthorized",
  "Forbidden",
  "NotFound",
  "Conflict",
  "PayloadTooLarge",
  "RateLimited",
  "ServiceUnavailable",
];

export function failureNameForStatus(status: number): FailureName | undefined {
  return FAILURE_NAMES.find((name) => FAILURE_STATUS[name] === status);
}

const GOOGLE_SIGN_IN_ORIGIN = "https://accounts.google.com";

/** The only addresses that sign-in may open. */
export function isGoogleSignInUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.origin === GOOGLE_SIGN_IN_ORIGIN && !url.username && !url.password;
  } catch {
    return false;
  }
}
