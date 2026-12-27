// Shared by the Worker and `infra/alchemy.run.ts`. Quotas count requests per client IP.
export const RATE_LIMIT_PERIOD_SECONDS = 60;

export const RATE_LIMITS = {
  inquiry: { binding: "INQUIRY_RATE_LIMIT", limit: 5 },
  auth: { binding: "AUTH_RATE_LIMIT", limit: 10 },
  admin: { binding: "ADMIN_RATE_LIMIT", limit: 60 },
  upload: { binding: "UPLOAD_RATE_LIMIT", limit: 20 },
} as const;

export type QuotaGroup = keyof typeof RATE_LIMITS;
