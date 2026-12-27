import { inSpan } from "@albatross/observability";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { HttpServerRequest, HttpServerResponse } from "effect/http";
import { HttpApiError } from "effect/http-api";
import { requireAdmin } from "../auth.ts";
import { admitWrite, OPERATION_POLICIES } from "./admission.ts";
import {
  AdminSession,
  Admission,
  ApiRequest,
  CurrentAdmin,
  IncomingRequest,
  isWriteOperation,
} from "./api.ts";

/** The first value of each parameter, because a repeated one must not make a request invalid. */
function firstSearchParams(url: string): Record<string, string> {
  const { searchParams } = new URL(url);
  return Object.fromEntries(
    [...searchParams.keys()].map((key) => [key, searchParams.get(key) ?? ""]),
  );
}

export const AdmissionLive = Layer.succeed(Admission, (next, { endpoint }) =>
  Effect.gen(function* () {
    const current = yield* IncomingRequest;
    const { request, env } = current;
    const { identifier } = endpoint;
    const admitted = isWriteOperation(identifier)
      ? yield* Effect.promise(() => admitWrite(request, env, OPERATION_POLICIES[identifier]))
      : request;
    if (admitted instanceof Response) return HttpServerResponse.raw(admitted);
    return yield* next.pipe(
      Effect.provideService(ApiRequest, { ...current, request: admitted }),
      Effect.provideService(
        HttpServerRequest.HttpServerRequest,
        HttpServerRequest.fromWeb(admitted),
      ),
      Effect.provideService(HttpServerRequest.ParsedSearchParams, firstSearchParams(admitted.url)),
    );
  }),
);

const invalidStatusFilter = () =>
  HttpServerResponse.jsonUnsafe(
    { error: 'Invalid status filter. Must be "new", "contacted", or "archived".' },
    { status: 400 },
  );

export const AdminSessionLive = Layer.succeed(AdminSession, (next) =>
  Effect.gen(function* () {
    const current = yield* ApiRequest;
    const session = yield* inSpan(
      "Auth.requireAdmin",
      Effect.promise(() => requireAdmin(current)),
    );
    if (!session.ok) return HttpServerResponse.raw(session.response);
    return yield* next.pipe(
      Effect.provideService(CurrentAdmin, { user: session.user, db: session.db }),
      Effect.catch((error) =>
        // The status filter is the only query that can be invalid.
        HttpApiError.HttpApiSchemaError.is(error) && error.kind === "Query"
          ? Effect.succeed(invalidStatusFilter())
          : Effect.fail(error),
      ),
    );
  }),
);
