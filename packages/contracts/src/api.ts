/**
 * Every operation of the site: inputs, results, failures and the headers callers rely on.
 *
 * Rules that hold for all of them:
 * - A GET also answers HEAD with the same status and headers and no body.
 * - Failures are `{ error }`. Cloudflare may answer 429 with plain text before the site runs, and
 *   Better Auth answers with `{ message }`, so clients go by the status.
 * - Auth and admin responses, including failures, are never stored in shared caches.
 */
import * as Schema from "effect/Schema";
import { HttpApi, HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import { OPERATIONS } from "./operations.ts";
import {
  ConflictResponse,
  FailureBodySchema,
  ForbiddenResponse,
  InvalidInputResponse,
  NotFoundResponse,
  PayloadTooLargeResponse,
  RateLimitedResponse,
  ServiceUnavailableResponse,
  UnauthorizedResponse,
} from "./schemas/failure.ts";
import {
  AdminJourneyResponseSchema,
  AdminJourneysResponseSchema,
  CreateInquiryPayloadSchema,
  CurrentAdminResponseSchema,
  InquiriesResponseSchema,
  InquiryCreatedResponseSchema,
  InquiryResponseSchema,
  InquiryStatusFilterSchema,
  JourneyPayloadSchema,
  LogoutResponseSchema,
  MediaAssetResponseSchema,
  MediaAssetsResponseSchema,
  MediaDeletedResponseSchema,
  OkSchema,
  PublicJourneysResponseSchema,
  PublicSiteMediaResponseSchema,
  SignInResponseSchema,
  SiteMediaPayloadSchema,
  SiteMediaSlotResponseSchema,
  SiteMediaSlotsResponseSchema,
  UpdateInquiryPayloadSchema,
} from "./schemas/index.ts";

export * from "./schemas/failure.ts";

const created = HttpApiSchema.status(201);

const forOneMinute = <S extends Schema.Top>(schema: S) =>
  HttpApiSchema.WithHeaders(schema, { "cache-control": Schema.Literal("public, max-age=60") });

const notStored = <S extends Schema.Top>(schema: S) =>
  HttpApiSchema.WithHeaders(schema, { "cache-control": Schema.Literal("no-store") });

const writeFailures = [
  InvalidInputResponse,
  ForbiddenResponse,
  PayloadTooLargeResponse,
  RateLimitedResponse,
  ServiceUnavailableResponse,
] as const;

const adminReadFailures = [
  UnauthorizedResponse,
  ForbiddenResponse,
  ServiceUnavailableResponse,
] as const;

const adminWriteFailures = [...writeFailures, UnauthorizedResponse] as const;

const mediaHeaders = {
  "cache-control": Schema.Literal("public, max-age=31536000, immutable"),
  "x-content-type-options": Schema.Literal("nosniff"),
  etag: Schema.String,
  /** Present when the image format was chosen from the caller's Accept header. */
  vary: Schema.optionalKey(Schema.Literal("Accept")),
};

export const PublicApi = HttpApiGroup.make("public").add(
  HttpApiEndpoint.get("listPublicJourneys", OPERATIONS.listPublicJourneys.path, {
    success: forOneMinute(PublicJourneysResponseSchema),
  }),
  HttpApiEndpoint.get("getPublicSiteMedia", OPERATIONS.getPublicSiteMedia.path, {
    success: forOneMinute(PublicSiteMediaResponseSchema),
  }),
  // An image for `<img>`, so the browser client has no method for it.
  HttpApiEndpoint.get("getMedia", OPERATIONS.getMedia.path, {
    params: { key: Schema.String },
    // Unusable values fall back to defaults instead of failing.
    query: {
      w: Schema.optionalKey(Schema.String),
      q: Schema.optionalKey(Schema.String),
      f: Schema.optionalKey(Schema.String),
    },
    headers: {
      accept: Schema.optionalKey(Schema.String),
      "if-none-match": Schema.optionalKey(Schema.String),
    },
    success: [
      HttpApiSchema.WithHeaders(
        HttpApiSchema.StreamUint8Array({
          contentType: ["image/webp", "image/jpeg", "image/png", "image/avif"],
        }),
        mediaHeaders,
      ),
      HttpApiSchema.WithHeaders(HttpApiSchema.Empty(304), mediaHeaders),
    ],
    error: [InvalidInputResponse, NotFoundResponse],
  }),
  HttpApiEndpoint.post("createInquiry", OPERATIONS.createInquiry.path, {
    payload: CreateInquiryPayloadSchema,
    success: InquiryCreatedResponseSchema.pipe(created),
    error: writeFailures,
  }),
);

/** Better Auth's own limiter. Its hint is in `X-Retry-After`, and its body has no `error`. */
const signInLimited = HttpApiSchema.WithHeaders(
  Schema.Union([FailureBodySchema, Schema.Struct({ message: Schema.String })]).pipe(
    HttpApiSchema.status(429),
  ),
  {
    "retry-after": Schema.optionalKey(Schema.String),
    "x-retry-after": Schema.optionalKey(Schema.String),
  },
);

export const AuthApi = HttpApiGroup.make("auth").add(
  HttpApiEndpoint.get("getCurrentAdmin", OPERATIONS.getCurrentAdmin.path, {
    success: notStored(CurrentAdminResponseSchema),
    error: adminReadFailures,
  }),
  HttpApiEndpoint.post("signInWithGoogle", OPERATIONS.signInWithGoogle.path, {
    // The inquiry to open afterwards.
    query: { inquiry: Schema.optionalKey(Schema.String) },
    success: notStored(SignInResponseSchema),
    error: [
      InvalidInputResponse,
      ForbiddenResponse,
      PayloadTooLargeResponse,
      ServiceUnavailableResponse,
      signInLimited,
    ],
  }),
  // Opened by Google, never by the client. Refusals redirect to the sign-in page as well.
  HttpApiEndpoint.get("googleCallback", OPERATIONS.googleCallback.path, {
    query: {
      state: Schema.optionalKey(Schema.String),
      code: Schema.optionalKey(Schema.String),
      error: Schema.optionalKey(Schema.String),
    },
    success: HttpApiSchema.WithHeaders(HttpApiSchema.Empty(302), {
      location: Schema.String,
      "cache-control": Schema.Literal("no-store"),
    }),
    error: ServiceUnavailableResponse,
  }),
  HttpApiEndpoint.post("logout", OPERATIONS.logout.path, {
    success: notStored(LogoutResponseSchema),
    error: writeFailures,
  }),
);

export const AdminApi = HttpApiGroup.make("admin").add(
  HttpApiEndpoint.get("listInquiries", OPERATIONS.listInquiries.path, {
    query: { status: Schema.optionalKey(InquiryStatusFilterSchema) },
    success: notStored(InquiriesResponseSchema),
    error: [InvalidInputResponse, ...adminReadFailures],
  }),
  HttpApiEndpoint.patch("updateInquiry", OPERATIONS.updateInquiry.path, {
    params: { id: Schema.String },
    payload: UpdateInquiryPayloadSchema,
    success: notStored(InquiryResponseSchema),
    error: [...adminWriteFailures, NotFoundResponse],
  }),
  HttpApiEndpoint.delete("deleteInquiry", OPERATIONS.deleteInquiry.path, {
    params: { id: Schema.String },
    success: notStored(OkSchema),
    error: [...adminWriteFailures, NotFoundResponse],
  }),
  HttpApiEndpoint.get("listJourneys", OPERATIONS.listJourneys.path, {
    success: notStored(AdminJourneysResponseSchema),
    error: adminReadFailures,
  }),
  HttpApiEndpoint.post("createJourney", OPERATIONS.createJourney.path, {
    payload: JourneyPayloadSchema,
    success: notStored(AdminJourneyResponseSchema.pipe(created)),
    error: [...adminWriteFailures, ConflictResponse],
  }),
  HttpApiEndpoint.get("getJourney", OPERATIONS.getJourney.path, {
    params: { slug: Schema.String },
    success: notStored(AdminJourneyResponseSchema),
    error: [InvalidInputResponse, NotFoundResponse, ...adminReadFailures],
  }),
  HttpApiEndpoint.put("updateJourney", OPERATIONS.updateJourney.path, {
    params: { slug: Schema.String },
    payload: JourneyPayloadSchema,
    success: notStored(AdminJourneyResponseSchema),
    error: [...adminWriteFailures, NotFoundResponse, ConflictResponse],
  }),
  HttpApiEndpoint.delete("deleteJourney", OPERATIONS.deleteJourney.path, {
    params: { slug: Schema.String },
    success: notStored(OkSchema),
    error: [...adminWriteFailures, NotFoundResponse],
  }),
  HttpApiEndpoint.get("listMedia", OPERATIONS.listMedia.path, {
    success: notStored(MediaAssetsResponseSchema),
    error: adminReadFailures,
  }),
  HttpApiEndpoint.post("uploadMedia", OPERATIONS.uploadMedia.path, {
    // One `file` part. Streamed, because the server has no disk to buffer it on.
    payload: Schema.Struct({ file: Schema.Unknown }).pipe(HttpApiSchema.asMultipartStream()),
    success: notStored(MediaAssetResponseSchema.pipe(created)),
    error: adminWriteFailures,
  }),
  HttpApiEndpoint.delete("deleteMedia", OPERATIONS.deleteMedia.path, {
    params: { key: Schema.String },
    success: notStored(MediaDeletedResponseSchema),
    error: [...adminWriteFailures, NotFoundResponse],
  }),
  HttpApiEndpoint.get("listSiteMedia", OPERATIONS.listSiteMedia.path, {
    success: notStored(SiteMediaSlotsResponseSchema),
    error: adminReadFailures,
  }),
  HttpApiEndpoint.put("updateSiteMedia", OPERATIONS.updateSiteMedia.path, {
    // An unknown slot is refused as invalid input, not as a missing address.
    params: { slot: Schema.String },
    payload: SiteMediaPayloadSchema,
    success: notStored(SiteMediaSlotResponseSchema),
    error: adminWriteFailures,
  }),
  HttpApiEndpoint.delete("resetSiteMedia", OPERATIONS.resetSiteMedia.path, {
    params: { slot: Schema.String },
    success: notStored(SiteMediaSlotResponseSchema),
    error: adminWriteFailures,
  }),
);

export class SiteApi extends HttpApi.make("albatross-society").add(PublicApi, AuthApi, AdminApi) {}
