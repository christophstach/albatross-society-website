import { InvalidInput, NotFound, ServiceUnavailable } from "@albatross/contracts/api";
import type { SpanName } from "@albatross/observability";
import * as Effect from "effect/Effect";
import { HttpApiSchema } from "effect/http-api";
import { repositoryEffect } from "../records.ts";
import { ApiRequest } from "./api.ts";

/** Answers that no shared cache may keep. */
export const notStored = <A>(body: A) =>
  HttpApiSchema.withHeaders({ body, headers: { "cache-control": "no-store" } as const });

/** Answers that every visitor shares for a minute. */
export const forOneMinute = <A>(body: A) =>
  HttpApiSchema.withHeaders({ body, headers: { "cache-control": "public, max-age=60" } as const });

/** Runs a repository method. Stored data that cannot be read answers 503. */
export const stored = <A>(
  name: SpanName,
  run: () => Promise<A>,
): Effect.Effect<A, ServiceUnavailable> =>
  repositoryEffect(name, run).pipe(
    Effect.mapError(({ message }) => new ServiceUnavailable({ message })),
  );

export const invalid = (message: string) => Effect.fail(new InvalidInput({ message }));

export const found = <A>(value: A | undefined, message: string): Effect.Effect<A, NotFound> =>
  value === undefined ? Effect.fail(new NotFound({ message })) : Effect.succeed(value);

type Validation<A> =
  | { readonly ok: true; readonly data: A }
  | { readonly ok: false; readonly error: string };

/** Reads the body with the shared schema. It accepts any content type, as callers may send none. */
export const readInput = <A>(validate: (body: unknown) => Validation<A>) =>
  Effect.gen(function* () {
    const { request } = yield* ApiRequest;
    const body: unknown = yield* Effect.tryPromise({
      try: () => request.json(),
      catch: () => new InvalidInput({ message: "Invalid JSON body." }),
    });
    const result = validate(body);
    return result.ok ? result.data : yield* invalid(result.error);
  });
