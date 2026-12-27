import * as Effect from "effect/Effect";
import { HttpServerResponse } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { googleCallback, requireAdmin, signIn, signOut } from "../../auth.ts";
import { ApiRequest, ServerApi, type ApiRequestShape } from "../api.ts";
import { notStored } from "../responses.ts";

/** Passes on Better Auth's own response with all its cookies. */
const respondWith = (run: (current: ApiRequestShape) => Promise<Response>) =>
  Effect.gen(function* () {
    const current = yield* ApiRequest;
    return HttpServerResponse.raw(yield* Effect.promise(() => run(current)));
  });

export const AuthHandlers = HttpApiBuilder.group(ServerApi, "auth", (handlers) =>
  handlers
    .handle("getCurrentAdmin", () =>
      Effect.gen(function* () {
        const current = yield* ApiRequest;
        const session = yield* Effect.promise(() => requireAdmin(current));
        return session.ok
          ? notStored({ user: session.user })
          : HttpServerResponse.raw(session.response);
      }),
    )
    .handleRaw("signInWithGoogle", () => respondWith(signIn))
    .handleRaw("googleCallback", () => respondWith(googleCallback))
    .handleRaw("logout", () => respondWith(signOut)),
);
