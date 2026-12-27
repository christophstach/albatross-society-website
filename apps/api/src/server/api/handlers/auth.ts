import { inSpan, type SpanName } from "@albatross/observability";
import * as Effect from "effect/Effect";
import { HttpServerResponse } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { googleCallback, requireAdmin, signIn, signOut } from "../../auth.ts";
import { ApiRequest, ServerApi, type ApiRequestShape } from "../api.ts";
import { notStored } from "../responses.ts";

/** Passes on Better Auth's own response with all its cookies. */
const respondWith = (name: SpanName, run: (current: ApiRequestShape) => Promise<Response>) =>
  Effect.gen(function* () {
    const current = yield* ApiRequest;
    return HttpServerResponse.raw(
      yield* inSpan(
        name,
        Effect.promise(() => run(current)),
      ),
    );
  });

export const AuthHandlers = HttpApiBuilder.group(ServerApi, "auth", (handlers) =>
  handlers
    .handle("getCurrentAdmin", () =>
      Effect.gen(function* () {
        const current = yield* ApiRequest;
        const session = yield* inSpan(
          "Auth.requireAdmin",
          Effect.promise(() => requireAdmin(current)),
        );
        return session.ok
          ? notStored({ user: session.user })
          : HttpServerResponse.raw(session.response);
      }),
    )
    .handleRaw("signInWithGoogle", () => respondWith("Auth.signIn", signIn))
    .handleRaw("googleCallback", () => respondWith("Auth.googleCallback", googleCallback))
    .handleRaw("logout", () => respondWith("Auth.signOut", signOut)),
);
