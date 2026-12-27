import type { StartMiddleware } from "@solidjs/vite-plugin";
import { domainErrorToResponse, StorageUnavailableError } from "../errors.ts";
import { handleWrite, WRITE_POLICIES, type WriteRoute } from "./admission.ts";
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
  readonly POST?: WriteRoute;
  readonly PUT?: WriteRoute;
  readonly PATCH?: WriteRoute;
  readonly DELETE?: WriteRoute;
}

interface RouteDefinition {
  readonly path: string;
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
    path,
    pattern: new RegExp(`^${escaped}$`),
    paramNames,
    handlers,
  };
}

const { inquiry, auth, admin, upload } = WRITE_POLICIES;

export const API_ROUTES: readonly RouteDefinition[] = [
  compileRoute("/sitemap.xml", sitemap),
  compileRoute("/api/inquiries", {
    POST: { handler: publicInquiries.POST, policy: inquiry },
  }),
  compileRoute("/api/journeys", publicJourneys),
  compileRoute("/api/site-media", publicSiteMedia),
  compileRoute("/api/media/:key", publicMediaByKey),
  compileRoute("/api/auth/me", authMe),
  compileRoute("/api/auth/logout", {
    POST: { handler: authLogout.POST, policy: auth },
  }),
  compileRoute("/api/auth/sign-in/google", {
    POST: { handler: authGoogleSignIn.POST, policy: auth },
  }),
  compileRoute("/api/auth/callback/google", authGoogleCallback),
  compileRoute("/api/admin/inquiries", adminInquiries),
  compileRoute("/api/admin/inquiries/:id", {
    PATCH: { handler: adminInquiryById.PATCH, policy: admin },
    DELETE: { handler: adminInquiryById.DELETE, policy: admin },
  }),
  compileRoute("/api/admin/journeys", {
    GET: adminJourneys.GET,
    POST: { handler: adminJourneys.POST, policy: admin },
  }),
  compileRoute("/api/admin/journeys/:slug", {
    GET: adminJourneyBySlug.GET,
    PUT: { handler: adminJourneyBySlug.PUT, policy: admin },
    DELETE: { handler: adminJourneyBySlug.DELETE, policy: admin },
  }),
  compileRoute("/api/admin/media", {
    GET: adminMedia.GET,
    POST: { handler: adminMedia.POST, policy: upload },
  }),
  compileRoute("/api/admin/media/:key", {
    DELETE: { handler: adminMediaByKey.DELETE, policy: admin },
  }),
  compileRoute("/api/admin/site-media", adminSiteMedia),
  compileRoute("/api/admin/site-media/:slot", {
    PUT: { handler: adminSiteMediaBySlot.PUT, policy: admin },
    DELETE: { handler: adminSiteMediaBySlot.DELETE, policy: admin },
  }),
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

/** A stored row that cannot be read answers 503 instead of failing as an unhandled exception. */
async function respond(run: () => Response | Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof StorageUnavailableError)) throw error;
    const response = domainErrorToResponse(error);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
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
  const apiEvent: APIEvent = {
    request: event.request,
    params: matched.params,
    locals: event.locals,
  };

  if (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE") {
    const route = matched.handlers[method];
    return route
      ? respond(() => handleWrite(apiEvent, route))
      : Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const handler =
    method === "GET"
      ? matched.handlers.GET
      : method === "HEAD"
        ? (matched.handlers.HEAD ?? matched.handlers.GET)
        : undefined;
  if (!handler) {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const response = await respond(() => handler(apiEvent));
  if (method === "HEAD" && !matched.handlers.HEAD) {
    return new Response(null, { status: response.status, headers: response.headers });
  }
  return response;
};
