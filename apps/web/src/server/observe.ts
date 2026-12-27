import {
  describeApiRequest,
  knownMethod,
  observe,
  routePattern,
  type Work,
} from "@albatross/observability";
import type { RuntimeEnvInput } from "./env.ts";

const LOCALE = /^\/zh-han[st](?=\/|$)/;

const page = (route: string) => ({ operation: "renderPage", route, pattern: routePattern(route) });

/** The website's addresses as patterns. A test compares them with the route files. */
const LOCALIZED_ROUTES = [
  "/",
  "/about",
  "/experiences",
  "/inquire",
  "/journeys",
  "/journeys/:slug",
  "/privacy",
].map(page);

const OTHER_ROUTES = [
  ...["/admin", "/admin/inquiries", "/admin/journeys/new", "/admin/journeys/:slug"].map(page),
  ...["/admin/login", "/admin/media"].map(page),
  { ...page("/robots.txt"), operation: "serveRobots" },
  { ...page("/sitemap.xml"), operation: "serveSitemap" },
  { ...page("/images/og/covers/:page/:key"), operation: "servePreview" },
];

/** Names a request without anything from its address, which visitors can fill freely. */
export function describeWebsiteRequest(
  method: string,
  pathname: string,
): Required<Pick<Work, "operation" | "method" | "route">> {
  if (pathname.startsWith("/api/")) return describeApiRequest(method, pathname);
  const locale = LOCALE.exec(pathname)?.[0] ?? "";
  const path = pathname.slice(locale.length) || "/";
  const known =
    LOCALIZED_ROUTES.find(({ pattern }) => pattern.test(path)) ??
    (locale ? undefined : OTHER_ROUTES.find(({ pattern }) => pattern.test(path)));
  return {
    operation: known?.operation ?? "unmatched",
    method: knownMethod(method),
    route: known ? (locale + known.route).replace(/(?<=.)\/$/, "") : "unmatched",
  };
}

/** Starts a new trace for one visitor's request and writes one record about it. */
export function observeWebsite(
  request: Request,
  env: RuntimeEnvInput,
  run: () => Promise<Response>,
): Promise<Response> {
  return observe(
    {
      kind: "request",
      service: "website",
      stage: env.VITE_DEPLOY_STAGE,
      ...describeWebsiteRequest(request.method, new URL(request.url).pathname),
    },
    run,
  );
}
