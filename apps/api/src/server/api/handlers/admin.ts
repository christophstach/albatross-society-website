import { Conflict } from "@albatross/contracts/api";
import { isSiteMediaSlotId } from "@albatross/web/content/media";
import * as Effect from "effect/Effect";
import { HttpServerResponse } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import type { AppDb } from "../../../db/client.ts";
import { extractR2Binding } from "../../env.ts";
import {
  deleteInquiry,
  listInquiries,
  updateInquiry,
  validateUpdateInquiryInput,
} from "../../inquiries.ts";
import {
  createJourney,
  deleteJourney,
  getJourneyRecordBySlug,
  listAllJourneys,
  updateJourney,
  validateJourneyInput,
} from "../../journeys.ts";
import { deleteMedia, isValidMediaKey, listMedia, uploadMedia } from "../../media.ts";
import {
  listSiteMedia,
  resetSiteMediaSlot,
  upsertSiteMediaSlot,
  validateSiteMediaInput,
} from "../../siteMedia.ts";
import { ApiRequest, CurrentAdmin, ServerApi } from "../api.ts";
import { found, invalid, notStored, readInput, stored } from "../responses.ts";

/** A segment of only spaces is not a usable address part. */
const required = (value: string, message: string) => {
  const trimmed = value.trim();
  return trimmed ? Effect.succeed(trimmed) : invalid(message);
};

const slotOf = (value: string) => {
  const slot = value.trim();
  return isSiteMediaSlotId(slot) ? Effect.succeed(slot) : invalid("Invalid site media slot.");
};

const refuseUsedSlug = (db: AppDb, slug: string) =>
  Effect.gen(function* () {
    if (yield* stored("JourneyRepository.getBySlug", () => getJourneyRecordBySlug(db, slug))) {
      return yield* Effect.fail(
        new Conflict({ message: `A journey with slug "${slug}" already exists.` }),
      );
    }
  });

const mediaBucket = Effect.map(ApiRequest, ({ env }) => extractR2Binding(env));

export const AdminHandlers = HttpApiBuilder.group(ServerApi, "admin", (handlers) =>
  handlers
    .handle("listInquiries", ({ query }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const inquiries = yield* stored("InquiryRepository.list", () =>
          listInquiries(db, query.status || undefined),
        );
        return notStored({ inquiries });
      }),
    )
    .handleRaw("updateInquiry", ({ params }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const id = yield* required(params.id, "Inquiry id is required.");
        const input = yield* readInput(validateUpdateInquiryInput);
        const updated = yield* stored("InquiryRepository.update", () =>
          updateInquiry(db, id, input),
        );
        return notStored({ inquiry: yield* found(updated, "Inquiry not found.") });
      }),
    )
    .handle("deleteInquiry", ({ params }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const id = yield* required(params.id, "Inquiry id is required.");
        const deleted = yield* stored("InquiryRepository.remove", () => deleteInquiry(db, id));
        yield* found(deleted || undefined, "Inquiry not found.");
        return notStored({ ok: true } as const);
      }),
    )
    .handle("listJourneys", () =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        return notStored({
          journeys: yield* stored("JourneyRepository.listAll", () => listAllJourneys(db)),
        });
      }),
    )
    .handleRaw("createJourney", () =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const input = yield* readInput(validateJourneyInput);
        yield* refuseUsedSlug(db, input.slug);
        return notStored({
          journey: yield* stored("JourneyRepository.create", () => createJourney(db, input)),
        });
      }),
    )
    .handle("getJourney", ({ params }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const slug = yield* required(params.slug, "Journey slug is required.");
        const journey = yield* stored("JourneyRepository.getBySlug", () =>
          getJourneyRecordBySlug(db, slug),
        );
        return notStored({ journey: yield* found(journey, "Journey not found.") });
      }),
    )
    .handleRaw("updateJourney", ({ params }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const slug = yield* required(params.slug, "Journey slug is required.");
        const input = yield* readInput(validateJourneyInput);
        if (input.slug !== slug) yield* refuseUsedSlug(db, input.slug);
        const updated = yield* stored("JourneyRepository.update", () =>
          updateJourney(db, slug, input),
        );
        return notStored({ journey: yield* found(updated, "Journey not found.") });
      }),
    )
    .handle("deleteJourney", ({ params }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const slug = yield* required(params.slug, "Journey slug is required.");
        const deleted = yield* stored("JourneyRepository.remove", () => deleteJourney(db, slug));
        yield* found(deleted || undefined, "Journey not found.");
        return notStored({ ok: true } as const);
      }),
    )
    .handle("listMedia", () =>
      Effect.gen(function* () {
        const bucket = yield* mediaBucket;
        return notStored({ assets: yield* stored("Media.list", () => listMedia(bucket)) });
      }),
    )
    .handleRaw("uploadMedia", () =>
      Effect.gen(function* () {
        const { request } = yield* ApiRequest;
        const form = yield* Effect.tryPromise(() => request.formData()).pipe(
          Effect.catch(() => invalid("Expected multipart/form-data payload.")),
        );
        const file = form.get("file");
        if (!file || typeof file === "string") {
          return yield* invalid('Missing "file" field in form data.');
        }
        const bucket = yield* mediaBucket;
        const result = yield* stored("Media.upload", () => uploadMedia(bucket, file));
        return result.ok
          ? notStored({ asset: result.asset })
          : HttpServerResponse.jsonUnsafe({ error: result.error }, { status: result.status });
      }),
    )
    .handle("deleteMedia", ({ params }) =>
      Effect.gen(function* () {
        const key = params.key.trim();
        if (!isValidMediaKey(key)) return yield* invalid("Invalid media key.");
        const bucket = yield* mediaBucket;
        const deleted = yield* stored("Media.remove", () => deleteMedia(bucket, key));
        yield* found(deleted || undefined, "Media object not found.");
        return notStored({ deleted: true, key } as const);
      }),
    )
    .handle("listSiteMedia", () =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        return notStored({
          slots: yield* stored("SiteMediaRepository.list", () => listSiteMedia(db)),
        });
      }),
    )
    .handleRaw("updateSiteMedia", ({ params }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const slot = yield* slotOf(params.slot);
        const input = yield* readInput(validateSiteMediaInput);
        return notStored({
          slot: yield* stored("SiteMediaRepository.upsert", () =>
            upsertSiteMediaSlot(db, slot, input),
          ),
        });
      }),
    )
    .handle("resetSiteMedia", ({ params }) =>
      Effect.gen(function* () {
        const { db } = yield* CurrentAdmin;
        const slot = yield* slotOf(params.slot);
        return notStored({
          slot: yield* stored("SiteMediaRepository.reset", () => resetSiteMediaSlot(db, slot)),
        });
      }),
    ),
);
