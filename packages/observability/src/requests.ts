import { OPERATIONS } from "@albatross/contracts/operations";
import type { Work } from "./scope.ts";

const METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);

/** Visitors can send any text as a method. */
export const knownMethod = (method: string): string => (METHODS.has(method) ? method : "OTHER");

/** Turns a pattern such as `/journeys/:slug` into an expression for whole paths. */
export const routePattern = (route: string): RegExp =>
  new RegExp(`^${route.replaceAll(/:[a-z]+/g, "[^/]+").replace(/\/$/, "")}/*$`);

const API_ROUTES = Object.entries(OPERATIONS).map(([operation, { method, path }]) => ({
  operation,
  method,
  route: path,
  pattern: routePattern(path),
}));

/** Names an API request by its operation and pattern, which contain nothing from its address. */
export function describeApiRequest(
  method: string,
  pathname: string,
): Required<Pick<Work, "operation" | "method" | "route">> {
  const atPath = API_ROUTES.filter(({ pattern }) => pattern.test(pathname));
  const wanted = method === "HEAD" ? "GET" : method;
  return {
    operation: atPath.find((route) => route.method === wanted)?.operation ?? "unmatched",
    method: knownMethod(method),
    route: atPath[0]?.route ?? "unmatched",
  };
}
