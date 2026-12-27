const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

/** Wait after each failed attempt. The last one outlasts a daily quota. */
const RETRY_DELAYS_MS = [
  MINUTE_MS,
  5 * MINUTE_MS,
  30 * MINUTE_MS,
  2 * HOUR_MS,
  8 * HOUR_MS,
  24 * HOUR_MS,
] as const;

export const MAX_ATTEMPTS = RETRY_DELAYS_MS.length + 1;
export const SEND_TIMEOUT_MS = 10_000;
export const STALE_CLAIM_MS = 5 * MINUTE_MS;

/** Cloudflare refused these messages for now. Every other provider code is final. */
const RETRYABLE_CODES: ReadonlySet<string> = new Set([
  "E_RATE_LIMIT_EXCEEDED",
  "E_DAILY_LIMIT_EXCEEDED",
  "E_EMAIL_SENDING_NOT_READY",
  "E_INTERNAL_SERVER_ERROR",
]);

export type SendResult =
  | { readonly type: "sent"; readonly messageId: string }
  /** Certainly not sent. Another attempt may succeed. */
  | { readonly type: "retryable"; readonly code: string }
  /** Certainly not sent. Another attempt would fail the same way. */
  | { readonly type: "refused"; readonly code: string }
  /** The provider may have accepted the message. */
  | { readonly type: "unknown"; readonly code: string };

export type Transition =
  | {
      readonly state: "sent";
      readonly messageId: string;
      readonly sentAt: Date;
      readonly lastError: null;
    }
  | { readonly state: "pending"; readonly nextAttemptAt: Date; readonly lastError: string }
  | { readonly state: "uncertain" | "failed"; readonly lastError: string };

function providerCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) return undefined;
  // Codes are stored and logged, so anything that is not one must not pass.
  return typeof error.code === "string" && /^E_[A-Z_]{1,60}$/.test(error.code)
    ? error.code
    : undefined;
}

export function classifySendError(error: unknown): SendResult {
  const code = providerCode(error);
  if (code) return { type: RETRYABLE_CODES.has(code) ? "retryable" : "refused", code };
  // The binding rejects a malformed message with a TypeError before sending it.
  if (error instanceof TypeError) return { type: "refused", code: "INVALID_MESSAGE" };
  return { type: "unknown", code: "UNKNOWN_ERROR" };
}

/** The state after the given attempt, counted from 1. */
export function nextTransition(result: SendResult, attempt: number, now: Date): Transition {
  switch (result.type) {
    case "sent":
      return { state: "sent", messageId: result.messageId, sentAt: now, lastError: null };
    case "unknown":
      return { state: "uncertain", lastError: result.code };
    case "refused":
      return { state: "failed", lastError: result.code };
    case "retryable": {
      const delay = RETRY_DELAYS_MS[attempt - 1];
      return delay === undefined
        ? { state: "failed", lastError: result.code }
        : {
            state: "pending",
            nextAttemptAt: new Date(now.getTime() + delay),
            lastError: result.code,
          };
    }
  }
}

/** Claims from before this time were interrupted. */
export function staleClaimCutoff(now: Date): Date {
  return new Date(now.getTime() - STALE_CLAIM_MS);
}
