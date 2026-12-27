import { describe, expect, it } from "vitest";
import { createAppRouter } from "./router";

/** The routes that an address opens, from the outside in. */
const frames = (path: string) =>
  createAppRouter(path)
    .matchRoutes(path)
    .map(({ routeId }) => routeId);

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

  it("keeps every admin address, with sign-in outside the shared frame", () => {
    for (const [path, routeId] of [
      ["/admin", "/admin/_workspace/"],
      ["/admin/media", "/admin/_workspace/media"],
      ["/admin/inquiries", "/admin/_workspace/inquiries"],
      ["/admin/journeys/new", "/admin/_workspace/journeys/new"],
      ["/admin/journeys/across-iberia", "/admin/_workspace/journeys/$slug"],
    ] as const) {
      expect(frames(path)).toEqual(["__root__", "/admin/_workspace", routeId]);
    }
    expect(frames("/admin/login")).toEqual(["__root__", "/admin/login"]);
  });
});
