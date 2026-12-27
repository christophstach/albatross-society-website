import { ServiceUnavailable } from "@albatross/contracts/api";
import { inSpan } from "@albatross/observability";
import * as Effect from "effect/Effect";
import { HttpServerResponse } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { createDb } from "../../../db/client.ts";
import { extractD1Binding, type RuntimeEnvInput } from "../../env.ts";
import { createInquiry, validateCreateInquiryInput } from "../../inquiries.ts";
import { listPublicJourneys } from "../../journeys.ts";
import { deliverNotification } from "../../notifications.ts";
import { getSiteMediaMap } from "../../siteMedia.ts";
import { ApiRequest, ServerApi } from "../api.ts";
import { serveMedia } from "../media-response.ts";
import { forOneMinute, readInput, stored } from "../responses.ts";

function openDb(env: RuntimeEnvInput) {
  const binding = extractD1Binding(env);
  return binding && createDb(binding);
}

export const PublicHandlers = HttpApiBuilder.group(ServerApi, "public", (handlers) =>
  handlers
    .handle("listPublicJourneys", () =>
      Effect.gen(function* () {
        const { env } = yield* ApiRequest;
        const journeys = yield* inSpan(
          "JourneyRepository.listPublic",
          Effect.promise(() => listPublicJourneys(openDb(env))),
        );
        return forOneMinute({ journeys });
      }),
    )
    .handle("getPublicSiteMedia", () =>
      Effect.gen(function* () {
        const { env } = yield* ApiRequest;
        const slots = yield* inSpan(
          "SiteMediaRepository.getMap",
          Effect.promise(() => getSiteMediaMap(openDb(env))),
        );
        return forOneMinute({ slots });
      }),
    )
    // Images stream from storage or the edge cache, so they are passed on as they are.
    .handleRaw("getMedia", ({ params }) =>
      Effect.gen(function* () {
        const current = yield* ApiRequest;
        const response = yield* inSpan(
          "Media.serve",
          Effect.promise(() => serveMedia(params.key, current)),
        );
        return HttpServerResponse.raw(response);
      }),
    )
    .handleRaw("createInquiry", () =>
      Effect.gen(function* () {
        const input = yield* readInput(validateCreateInquiryInput);
        const { env, waitUntil } = yield* ApiRequest;
        const db = openDb(env);
        if (!db)
          return yield* Effect.fail(new ServiceUnavailable({ message: "Database unavailable" }));
        const id = yield* stored("InquiryRepository.create", async () => {
          const record = await createInquiry(db, input);
          // Started here, so a visitor who leaves cannot stop it.
          const delivery = deliverNotification(db, env, record.id);
          if (waitUntil) waitUntil(delivery);
          else await delivery;
          return record.id;
        });
        return { ok: true, id } as const;
      }),
    ),
);
