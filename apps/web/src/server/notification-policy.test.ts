import { describe, expect, it } from "vitest";
import {
  classifySendError,
  MAX_ATTEMPTS,
  nextTransition,
  staleClaimCutoff,
} from "./notification-policy.ts";

const now = new Date("2026-12-27T12:00:00.000Z");
const coded = (code: unknown) => Object.assign(new Error("private details"), { code });

describe("classifySendError", () => {
  it.each([
    "E_RATE_LIMIT_EXCEEDED",
    "E_DAILY_LIMIT_EXCEEDED",
    "E_EMAIL_SENDING_NOT_READY",
    "E_INTERNAL_SERVER_ERROR",
  ])("retries %s", (code) => {
    expect(classifySendError(coded(code))).toEqual({ type: "retryable", code });
  });

  it.each([
    "E_VALIDATION_ERROR",
    "E_FIELD_MISSING",
    "E_TOO_MANY_RECIPIENTS",
    "E_TOO_MANY_ATTACHMENTS",
    "E_SENDER_NOT_VERIFIED",
    "E_SENDER_DOMAIN_NOT_AVAILABLE",
    "E_SENDER_DOMAIN_NOT_CONFIGURED",
    "E_RECIPIENT_NOT_ALLOWED",
    "E_RECIPIENT_PLAN_RESTRICTED",
    "E_RECIPIENT_SUPPRESSED",
    "E_ACCOUNT_SUSPENDED",
    "E_CONTENT_TOO_LARGE",
    "E_DELIVERY_FAILED",
    "E_HEADER_NOT_ALLOWED",
    "E_ADDED_LATER",
  ])("treats %s as final", (code) => {
    expect(classifySendError(coded(code))).toEqual({ type: "refused", code });
  });

  it("treats a malformed message as final", () => {
    expect(classifySendError(new TypeError("private details"))).toEqual({
      type: "refused",
      code: "INVALID_MESSAGE",
    });
  });

  it.each([
    new Error("Network connection lost."),
    coded(500),
    coded("jane@example.com"),
    coded("E_ for jane@example.com"),
    "text",
    null,
  ])("treats %s as unknown and never repeats its text", (error) => {
    expect(classifySendError(error)).toEqual({ type: "unknown", code: "UNKNOWN_ERROR" });
  });
});

describe("nextTransition", () => {
  it.each([
    [1, "2026-12-27T12:01:00.000Z"],
    [2, "2026-12-27T12:05:00.000Z"],
    [3, "2026-12-27T12:30:00.000Z"],
    [4, "2026-12-27T14:00:00.000Z"],
    [5, "2026-12-27T20:00:00.000Z"],
    [6, "2026-12-28T12:00:00.000Z"],
  ])("schedules the attempt after attempt %i for %s", (attempt, next) => {
    expect(nextTransition({ type: "retryable", code: "E_X" }, attempt, now)).toEqual({
      state: "pending",
      nextAttemptAt: new Date(next),
      lastError: "E_X",
    });
  });

  it("stops after the seventh attempt", () => {
    expect(MAX_ATTEMPTS).toBe(7);
    expect(nextTransition({ type: "retryable", code: "E_X" }, 7, now)).toEqual({
      state: "failed",
      lastError: "E_X",
    });
  });

  it("ends on success, refusal and unknown outcomes at the first attempt", () => {
    expect(nextTransition({ type: "sent", messageId: "m" }, 1, now)).toEqual({
      state: "sent",
      messageId: "m",
      sentAt: now,
      lastError: null,
    });
    expect(nextTransition({ type: "refused", code: "E_X" }, 1, now)).toEqual({
      state: "failed",
      lastError: "E_X",
    });
    expect(nextTransition({ type: "unknown", code: "TIMEOUT" }, 1, now)).toEqual({
      state: "uncertain",
      lastError: "TIMEOUT",
    });
  });
});

it("gives a claim five minutes", () => {
  expect(staleClaimCutoff(now)).toEqual(new Date("2026-12-27T11:55:00.000Z"));
});
