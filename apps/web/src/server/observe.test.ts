import { describe, expect, it } from "vitest";
import { describeWebsiteRequest } from "./observe.ts";

const routeFiles = Object.keys(import.meta.glob("../routes/**/*.tsx"));

describe("website routes", () => {
  it("cover every route file", () => {
    const routes = routeFiles
      .filter((file) => !file.endsWith("/__root.tsx"))
      .map((file) =>
        file
          .replace("../routes", "")
          .replace(/\.tsx$/, "")
          // A layout without a path of its own, which is not part of the address.
          .replace(/\/_\w+/, "")
          .replace(/\/index$/, "")
          .replaceAll("$", ":"),
      );
    expect(routes.length).toBeGreaterThan(20);
    for (const route of routes) {
      expect(describeWebsiteRequest("GET", route.replace(":slug", "algarve") || "/")).toEqual({
        operation: "renderPage",
        method: "GET",
        route: route || "/",
      });
    }
  });

  it.each([
    ["/zh-hant/", "renderPage", "/zh-hant"],
    ["/robots.txt", "serveRobots", "/robots.txt"],
    ["/sitemap.xml/", "serveSitemap", "/sitemap.xml"],
    [
      "/images/og/covers/journeys-v1/coast.webp.jpg",
      "servePreview",
      "/images/og/covers/:page/:key",
    ],
    ["/api/admin/inquiries/inq-1", "unmatched", "/api/admin/inquiries/:id"],
    ["/jane.golfer@example.com", "unmatched", "unmatched"],
    ["/zh-hans/jane", "unmatched", "unmatched"],
    ["/zh-hans/admin", "unmatched", "unmatched"],
    ["/api/jane", "unmatched", "unmatched"],
  ])("name %s as %s at %s", (path, operation, route) => {
    expect(describeWebsiteRequest("GET", path)).toEqual({ operation, method: "GET", route });
  });
});
