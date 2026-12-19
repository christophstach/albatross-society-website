import type { StartMiddleware } from "@solidjs/vite-plugin";
import * as adminInquiryById from "./routes/admin/inquiries/[id].ts";
import * as adminInquiries from "./routes/admin/inquiries/index.ts";
import * as adminJourneyBySlug from "./routes/admin/journeys/[slug].ts";
import * as adminJourneys from "./routes/admin/journeys/index.ts";
import * as adminMediaByKey from "./routes/admin/media/[key].ts";
import * as adminMedia from "./routes/admin/media/index.ts";
import * as adminSiteMediaBySlot from "./routes/admin/site-media/[slot].ts";
import * as adminSiteMedia from "./routes/admin/site-media/index.ts";
import * as authGoogleCallback from "./routes/auth/callback/google.ts";
import * as authLogout from "./routes/auth/logout.ts";
import * as authMe from "./routes/auth/me.ts";
import * as authGoogleSignIn from "./routes/auth/sign-in/google.ts";
import * as publicInquiries from "./routes/inquiries.ts";
import * as publicJourneys from "./routes/journeys.ts";
import * as publicMediaByKey from "./routes/media/[key].ts";
import * as publicSiteMedia from "./routes/site-media.ts";
import * as sitemap from "./sitemap.ts";
import type { APIEvent, APIHandler } from "./types.ts";

interface RouteHandlers {
  readonly GET?: APIHandler;
  readonly HEAD?: APIHandler;
  readonly POST?: APIHandler;
  readonly PUT?: APIHandler;
  readonly PATCH?: APIHandler;
  readonly DELETE?: APIHandler;
}

interface RouteDefinition {
  readonly pattern: RegExp;
  readonly paramNames: readonly string[];
  readonly handlers: RouteHandlers;
}

function compileRoute(path: string, handlers: RouteHandlers): RouteDefinition {
  const paramNames: string[] = [];
  const escaped = path
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) {
        paramNames.push(segment.slice(1));
        return "([^/]+)";
      }
      return segment.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");

  return {
    pattern: new RegExp(`^${escaped}$`),
    paramNames,
    handlers,
  };
}

const API_ROUTES: readonly RouteDefinition[] = [
  compileRoute("/sitemap.xml", sitemap),
  compileRoute("/api/inquiries", publicInquiries),
  compileRoute("/api/journeys", publicJourneys),
  compileRoute("/api/site-media", publicSiteMedia),
  compileRoute("/api/media/:key", publicMediaByKey),
  compileRoute("/api/auth/me", authMe),
  compileRoute("/api/auth/logout", authLogout),
  compileRoute("/api/auth/sign-in/google", authGoogleSignIn),
  compileRoute("/api/auth/callback/google", authGoogleCallback),
  compileRoute("/api/admin/inquiries", adminInquiries),
  compileRoute("/api/admin/inquiries/:id", adminInquiryById),
  compileRoute("/api/admin/journeys", adminJourneys),
  compileRoute("/api/admin/journeys/:slug", adminJourneyBySlug),
  compileRoute("/api/admin/media", adminMedia),
  compileRoute("/api/admin/media/:key", adminMediaByKey),
  compileRoute("/api/admin/site-media", adminSiteMedia),
  compileRoute("/api/admin/site-media/:slot", adminSiteMediaBySlot),
];

function matchRoute(
  pathname: string,
): { readonly handlers: RouteHandlers; readonly params: Record<string, string> } | undefined {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  for (const route of API_ROUTES) {
    const match = route.pattern.exec(normalized);
    if (!match) {
      continue;
    }
    const params: Record<string, string> = {};
    for (let index = 0; index < route.paramNames.length; index += 1) {
      const name = route.paramNames[index];
      const rawValue = match[index + 1];
      if (name !== undefined && rawValue !== undefined) {
        try {
          params[name] = decodeURIComponent(rawValue);
        } catch {
          params[name] = rawValue;
        }
      }
    }
    return { handlers: route.handlers, params };
  }
  return undefined;
}

export const apiRouterMiddleware: StartMiddleware = async (event, next) => {
  const url = new URL(event.request.url);
  const matched = matchRoute(url.pathname);
  if (!matched) {
    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return next();
  }

  const method = event.request.method.toUpperCase();
  const handler =
    method === "GET"
      ? matched.handlers.GET
      : method === "HEAD"
        ? (matched.handlers.HEAD ?? matched.handlers.GET)
        : method === "POST"
          ? matched.handlers.POST
          : method === "PUT"
            ? matched.handlers.PUT
            : method === "PATCH"
              ? matched.handlers.PATCH
              : method === "DELETE"
                ? matched.handlers.DELETE
                : undefined;

  if (!handler) {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const apiEvent: APIEvent = {
    request: event.request,
    params: matched.params,
    locals: event.locals,
  };

  const response = await handler(apiEvent);
  if (method === "HEAD" && !matched.handlers.HEAD) {
    return new Response(null, { status: response.status, headers: response.headers });
  }
  return response;
};
