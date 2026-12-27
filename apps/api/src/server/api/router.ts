import { OPERATIONS } from "@albatross/contracts/operations";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  HttpRouter,
  HttpServer,
  HttpServerError,
  HttpServerRequest,
  HttpServerResponse,
} from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import type { RuntimeEnvInput } from "../env.ts";
import { IncomingRequest, ServerApi, type WaitUntil } from "./api.ts";
import { AdminHandlers } from "./handlers/admin.ts";
import { AuthHandlers } from "./handlers/auth.ts";
import { PublicHandlers } from "./handlers/public.ts";
import { AdminSessionLive, AdmissionLive } from "./middleware.ts";

const OPERATION_PATHS = Object.values(OPERATIONS).map(
  ({ path }) => new RegExp(`^${path.replaceAll(/:[a-z]+/g, "[^/]+")}/*$`),
);

/** A known address answers 405 to a method it does not support, and an unknown one 404. */
function unrouted(url: string): HttpServerResponse.HttpServerResponse {
  const [pathname = ""] = url.split(/[?#]/);
  return OPERATION_PATHS.some((path) => path.test(pathname))
    ? HttpServerResponse.jsonUnsafe({ error: "Method not allowed" }, { status: 405 })
    : HttpServerResponse.jsonUnsafe({ error: "Not found" }, { status: 404 });
}

const PRIVATE_PATH = /^\/api\/(?:admin|auth)\//;

/** Failures about sign-in and private data are not cached either. */
function withoutCaching(url: string, response: HttpServerResponse.HttpServerResponse) {
  return response.status >= 400 && PRIVATE_PATH.test(url)
    ? HttpServerResponse.setHeader(response, "cache-control", "no-store")
    : response;
}

/** Database errors can contain submitted values, so only their type and cause are logged. */
function logFailure(error: unknown): void {
  const { name, cause } = error instanceof Error ? error : { name: typeof error, cause: undefined };
  // oxlint-disable-next-line no-console -- Workers Logs reads this format until every Worker logs through Effect.
  console.error("API request failed.", {
    error: name,
    cause: cause instanceof Error ? cause.message : undefined,
  });
}

const isUnrouted = (error: unknown) =>
  error instanceof HttpServerError.HttpServerError && error.reason._tag === "RouteNotFound";

/** Runs around every request. An unexpected failure answers 500 without a body. */
const Outermost = HttpRouter.middleware(
  (route) =>
    Effect.gen(function* () {
      const { url } = yield* HttpServerRequest.HttpServerRequest;
      return yield* route.pipe(
        Effect.map((response) => withoutCaching(url, response)),
        Effect.catchCause((cause) => {
          if (Cause.hasInterruptsOnly(cause)) return Effect.failCause(cause);
          const error = Cause.squash(cause);
          if (isUnrouted(error)) return Effect.succeed(unrouted(url));
          logFailure(error);
          return Effect.succeed(HttpServerResponse.empty({ status: 500 }));
        }),
      );
    }),
  { global: true },
);

const { handler } = HttpRouter.toWebHandler(
  HttpApiBuilder.layer(ServerApi).pipe(
    Layer.provide([PublicHandlers, AuthHandlers, AdminHandlers]),
    Layer.provide([AdmissionLive, AdminSessionLive]),
    Layer.merge(Outermost),
    Layer.provide(HttpServer.layerServices),
  ),
  {
    disableLogger: true,
    routerConfig: {
      caseSensitive: true,
      ignoreDuplicateSlashes: false,
      useSemicolonDelimiter: false,
      decodeStaticPath: false,
      maxParamLength: 16_384,
    },
  },
);

/**
 * The address for the router. Slashes at the end do not matter, and a part that cannot be decoded
 * is used as it is, so it gets a normal answer about its value.
 */
function routableUrl(url: URL): string {
  const segments = url.pathname
    .replace(/\/+$/, "")
    .split("/")
    .map((segment) => {
      try {
        // The bundler removes this check unless its result is used.
        return decodeURIComponent(segment) === "" ? "" : segment;
      } catch {
        return encodeURIComponent(segment);
      }
    });
  return url.origin + segments.join("/") + url.search;
}

/** Answers every request the website forwards, except the preview images. */
export async function handleApi(
  request: Request,
  env: RuntimeEnvInput,
  waitUntil?: WaitUntil,
): Promise<Response> {
  const url = routableUrl(new URL(request.url));
  const routed = url === request.url ? request : new Request(url, { method: request.method });
  const response = await handler(
    routed,
    Context.make(IncomingRequest, { request, env, waitUntil }),
  );
  // The runtime sets the length of JSON. Images keep the one they were stored with.
  if (response.headers.get("content-type") === "application/json") {
    response.headers.delete("content-length");
  }
  return response;
}
