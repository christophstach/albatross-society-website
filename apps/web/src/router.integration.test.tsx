import { describe, expect, it } from "vitest";
import { createAppRouter } from "./router";

describe("Dedicated subpages and localized re-exports", () => {
  it("registers all localized routes in the generated TanStack route tree", () => {
    const childRoutes = Object.keys(createAppRouter("/").routesById);
    for (const expected of [
      "/",
      "/about",
      "/experiences",
      "/inquire",
      "/privacy",
      "/journeys/",
      "/journeys/$slug",
      "/zh-hans/",
      "/zh-hans/about",
      "/zh-hans/experiences",
      "/zh-hans/inquire",
      "/zh-hans/privacy",
      "/zh-hans/journeys/",
      "/zh-hans/journeys/$slug",
      "/zh-hant/",
      "/zh-hant/about",
      "/zh-hant/experiences",
      "/zh-hant/inquire",
      "/zh-hant/privacy",
      "/zh-hant/journeys/",
      "/zh-hant/journeys/$slug",
    ]) {
      expect(childRoutes).toContain(expected);
    }
  });
});
