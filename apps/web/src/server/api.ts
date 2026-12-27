import { isPublicJourneysResponse } from "@albatross/contracts/guards";
import { noteFailure, setTraceHeaders } from "@albatross/observability";
import type { StartMiddleware, StartRequestEvent } from "@solidjs/vite-plugin";
import type { Journey } from "../content/journeys/index.ts";
import { extractApiBinding, extractRuntimeEnv } from "./env.ts";

/** Pages wait at most this long for the API before they use their fallback. */
const PAGE_TIMEOUT_MS = 5000;

const UNAVAILABLE = "API_UNAVAILABLE";

/** Sends a new request to the private API. Returns undefined when it cannot answer. */
async function callApi(event: StartRequestEvent, request: Request): Promise<Response | undefined> {
  const api = extractApiBinding(extractRuntimeEnv(event));
  if (!api) return undefined;
  setTraceHeaders(request.headers);
  try {
    return await api.fetch(request);
  } catch (error) {
    noteFailure(error, UNAVAILABLE);
    return undefined;
  }
}

/**
 * Passes on the visitor's request with its address, body, cookies and client address. Only the
 * trace headers are replaced, because visitors could forge them.
 * Redirects belong to the browser, so they are not followed here.
 */
export async function forwardToApi(event: StartRequestEvent): Promise<Response | undefined> {
  const response = await callApi(event, new Request(event.request, { redirect: "manual" }));
  // Headers from a binding are immutable, and the security middleware adds to them.
  return response && new Response(response.body, response);
}

/** Reads one API address while a page renders. Only the visitor's cookies travel with it. */
export async function readFromApi(
  event: StartRequestEvent,
  path: string,
  headers: HeadersInit = {},
): Promise<{ readonly status: number; readonly body: unknown } | undefined> {
  const signal = AbortSignal.timeout(PAGE_TIMEOUT_MS);
  const request = new Request(new URL(path, event.request.url), { headers, signal });
  const response = await callApi(event, request);
  if (!response) return undefined;
  try {
    const body: unknown = await response.json();
    return { status: response.status, body };
  } catch (error) {
    noteFailure(error, UNAVAILABLE);
    return undefined;
  }
}

/** The stored public journeys, or undefined when pages must use the built-in ones. */
export async function loadPublicJourneys(
  event: StartRequestEvent,
): Promise<readonly Journey[] | undefined> {
  const answer = await readFromApi(event, "/api/journeys");
  return answer?.status === 200 && isPublicJourneysResponse(answer.body)
    ? answer.body.journeys
    : undefined;
}

export const forwardApiRequests: StartMiddleware = async (event, next) => {
  if (!new URL(event.request.url).pathname.startsWith("/api/")) return next();
  return (
    (await forwardToApi(event)) ??
    Response.json(
      { error: "The service is temporarily unavailable. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    )
  );
};
