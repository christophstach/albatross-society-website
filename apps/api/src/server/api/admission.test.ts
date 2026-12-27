import { OPERATIONS } from "@albatross/contracts/operations";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "@albatross/web/content/journeys";
import { RATE_LIMITS } from "../rate-limits.ts";
import { validateCreateInquiryInput } from "../inquiries.ts";
import {
  declaresTooManyBytes,
  getQuotaKey,
  isAllowedOrigin,
  OPERATION_POLICIES,
  readBoundedBody,
  WRITE_POLICIES,
  type WritePolicy,
} from "./admission.ts";
import type { WriteOperation } from "./api.ts";

function streamOf(...sizes: number[]) {
  const cancel = vi.fn();
  let index = 0;
  const pull = vi.fn((controller: ReadableStreamDefaultController<Uint8Array<ArrayBuffer>>) => {
    const size = sizes[index];
    index += 1;
    if (size === undefined) controller.close();
    else controller.enqueue(new Uint8Array(size));
  });
  return { stream: new ReadableStream({ pull, cancel }, { highWaterMark: 0 }), pull, cancel };
}

const encoded = (value: string) => new TextEncoder().encode(value).byteLength;

describe("write admission rules", () => {
  it("accepts only the exact configured origin", () => {
    const site = "https://example.com";
    expect(isAllowedOrigin(site, site)).toBe(true);
    for (const origin of [null, "", "null", "http://example.com", "https://example.com.evil.test"])
      expect(isAllowedOrigin(origin, site)).toBe(false);
    expect(isAllowedOrigin("", "")).toBe(false);
  });

  it("rejects a declared size only above the budget", () => {
    expect(declaresTooManyBytes("100", 100)).toBe(false);
    expect(declaresTooManyBytes("101", 100)).toBe(true);
    expect(declaresTooManyBytes(null, 100)).toBe(false);
    expect(declaresTooManyBytes("unknown", 100)).toBe(false);
  });

  it("keys quotas by client IP and allows a missing one only locally", () => {
    expect(getQuotaKey("192.0.2.1", false)).toBe("192.0.2.1");
    expect(getQuotaKey("192.0.2.1", true)).toBe("192.0.2.1");
    expect(getQuotaKey(null, true)).toBe("local");
    expect(getQuotaKey(null, false)).toBeUndefined();
    expect(getQuotaKey(" ", false)).toBeUndefined();
  });

  it("reads a body of exactly the budget", async () => {
    const { stream, cancel } = streamOf(60, 40);
    expect((await readBoundedBody(stream, 100))?.size).toBe(100);
    expect(cancel).not.toHaveBeenCalled();
  });

  it("stops reading one byte over the budget", async () => {
    const { stream, pull, cancel } = streamOf(60, 41, 1000);
    expect(await readBoundedBody(stream, 100)).toBeUndefined();
    expect(pull).toHaveBeenCalledTimes(2);
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("requires a quota group and a budget for every mutation", () => {
    const writes = Object.entries(OPERATIONS)
      .filter(([, { method }]) => method !== "GET")
      .map(([name]) => name);
    expect(Object.keys(OPERATION_POLICIES).toSorted()).toEqual(writes.toSorted());
    for (const { group, maxBytes } of Object.values(OPERATION_POLICIES)) {
      expect(RATE_LIMITS).toHaveProperty(group);
      expect(maxBytes).toBeGreaterThan(0);
    }
    // A new write operation without a policy is a type error.
    expectTypeOf<Omit<typeof OPERATION_POLICIES, "logout">>().not.toExtend<
      Record<WriteOperation, WritePolicy>
    >();
    expectTypeOf<{ group: "admin" }>().not.toExtend<WritePolicy>();
  });

  it("fits the bundled journey and the longest valid inquiry", () => {
    expect(encoded(JSON.stringify(ACROSS_IBERIA_JOURNEY))).toBeLessThan(
      WRITE_POLICIES.admin.maxBytes,
    );

    const inquiry = {
      name: "a".repeat(120),
      email: "a".repeat(194) + "@b.com",
      journeySlug: "a".repeat(80),
      groupSize: "a".repeat(80),
      preferredSeason: "a".repeat(120),
      message: "a".repeat(4000),
      locale: "zh-Hant",
      website: "",
      elapsedMs: Number.MAX_SAFE_INTEGER,
    };
    expect(validateCreateInquiryInput(inquiry).ok).toBe(true);
    // Six bytes per character is the longest JSON escape, such as \u9ad8.
    const escaped = JSON.stringify(inquiry).replaceAll("a", String.raw`\u0061`);
    expect(encoded(escaped)).toBeLessThan(WRITE_POLICIES.inquiry.maxBytes);
  });
});
