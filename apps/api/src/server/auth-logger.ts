import { describeError, isError, writeRecord } from "@albatross/observability";

/**
 * Better Auth's messages that identify a problem. It also logs whole errors and input from the
 * address, so nothing else of an entry is kept.
 */
const CODES: ReadonlyMap<string, string> = new Map([
  ["INVALID_CALLBACK_REQUEST", "AUTH_CALLBACK_INVALID"],
  ["State not found", "AUTH_STATE_MISSING"],
  ["Failed to parse state", "AUTH_STATE_INVALID"],
  ["Failed to create verification", "AUTH_STATE_NOT_STORED"],
  ["Code not found", "AUTH_CODE_MISSING"],
  ["Failed to validate authorization code", "AUTH_CODE_REJECTED"],
  ["OAuth issuer mismatch", "AUTH_ISSUER_MISMATCH"],
  ["Unable to get user info", "AUTH_PROFILE_UNAVAILABLE"],
  ["Unable to create OAuth user", "AUTH_USER_NOT_CREATED"],
  ["unable_to_create_user", "AUTH_USER_NOT_CREATED"],
  ["unable_to_create_session", "AUTH_SESSION_NOT_CREATED"],
]);

/** Better Auth sees no email when `mapProfileToUser` refuses the account. */
const NOT_APPROVED = /^Provider "google" did not return an email/;

const codeOf = (message: string) =>
  CODES.get(message) ?? (NOT_APPROVED.test(message) ? "AUTH_NOT_APPROVED" : undefined);

export const authLogger = {
  log(level: "debug" | "info" | "warn" | "error", message: string, ...details: readonly unknown[]) {
    const error = details.find(isError);
    writeRecord(level === "error" ? "Error" : "Warn", "authProblem", {
      ...(error ? describeError(error) : {}),
      errorCode: codeOf(message) ?? describeError(error).errorCode ?? "AUTH_PROBLEM",
    });
  },
};
