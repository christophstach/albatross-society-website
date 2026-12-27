import { HttpApi } from "effect/http-api";
import { describe, expect, it } from "vitest";
import { SiteApi } from "./api.ts";
import {
  FAILURE_STATUS,
  failureNameForStatus,
  isGoogleSignInUrl,
  OPERATIONS,
} from "./operations.ts";

describe("operations", () => {
  it("defines the contract of every address, with the same method", () => {
    const defined: Record<string, { method: string; path: string }> = {};
    HttpApi.reflect(SiteApi, {
      onGroup: () => undefined,
      onEndpoint: ({ endpoint }) => {
        defined[endpoint.identifier] = { method: endpoint.method, path: endpoint.path };
      },
    });
    expect(defined).toEqual(OPERATIONS);
  });

  it("recognizes each failure by its status", () => {
    for (const [name, status] of Object.entries(FAILURE_STATUS)) {
      expect(failureNameForStatus(status)).toBe(name);
    }
    expect(failureNameForStatus(500)).toBeUndefined();
  });

  it.each([
    ["https://accounts.google.com/o/oauth2/v2/auth?state=1", true],
    ["https://accounts.google.com.example.org/", false],
    ["https://accounts.google.com@example.org/", false],
    ["https://user@accounts.google.com/", false],
    ["http://accounts.google.com/", false],
    ["javascript:alert(1)//https://accounts.google.com", false],
    ["/admin", false],
    ["", false],
  ])("decides whether sign-in may open %s", (url, allowed) => {
    expect(isGoogleSignInUrl(url)).toBe(allowed);
  });
});
