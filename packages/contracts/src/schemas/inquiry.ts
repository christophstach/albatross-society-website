import * as Schema from "effect/Schema";
import {
  EMAIL_PATTERN,
  MAX_ADMIN_NOTES_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_GROUP_SIZE_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PREFERRED_SEASON_LENGTH,
  MAX_SLUG_LENGTH,
  MIN_FORM_ELAPSED_MS,
  SLUG_PATTERN,
} from "../limits.ts";
import { LocaleSchema, TrimmedString } from "./common.ts";

export const InquiryStatusSchema = Schema.Literals(["new", "contacted", "archived"]);
export type InquiryStatus = typeof InquiryStatusSchema.Type;

const NotificationSchema = Schema.Struct({
  state: Schema.Literals(["pending", "sending", "sent", "uncertain", "failed"]),
  attempts: Schema.Int,
  lastError: Schema.NullOr(Schema.String),
});
export type InquiryNotification = typeof NotificationSchema.Type;

export const InquirySchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
  journeySlug: Schema.NullOr(Schema.String),
  groupSize: Schema.String,
  preferredSeason: Schema.String,
  message: Schema.String,
  locale: LocaleSchema,
  status: InquiryStatusSchema,
  adminNotes: Schema.String,
  createdAt: Schema.String,
  updatedAt: Schema.String,
});
export type Inquiry = typeof InquirySchema.Type;

/** Only the list knows about notifications. Null means the inquiry is older than them. */
export const InquiryListItemSchema = Schema.Struct({
  ...InquirySchema.fields,
  notification: Schema.NullOr(NotificationSchema),
});
export type InquiryListItem = typeof InquiryListItemSchema.Type;

export const InquiryCreatedResponseSchema = Schema.Struct({
  ok: Schema.Literal(true),
  id: Schema.String,
});
export const InquiriesResponseSchema = Schema.Struct({
  inquiries: Schema.Array(InquiryListItemSchema),
});
export const InquiryResponseSchema = Schema.Struct({ inquiry: InquirySchema });

/** An empty filter lists every inquiry. */
export const InquiryStatusFilterSchema = TrimmedString.pipe(
  Schema.decodeTo(Schema.Literals(["", "new", "contacted", "archived"])),
);

const optionalTrimmedString = (fieldName: string, maxLength: number) =>
  Schema.optional(
    Schema.NullOr(
      TrimmedString.check(
        Schema.isMaxLength(maxLength, {
          message: `${fieldName} must be at most ${maxLength} characters.`,
        }),
      ),
    ),
  );

const emailMessage = {
  message: `email must be a valid email address of at most ${MAX_EMAIL_LENGTH} characters.`,
};

export const CreateInquiryPayloadSchema = Schema.Struct({
  name: TrimmedString.check(
    Schema.isMinLength(1, { message: "name must not be empty." }),
    Schema.isMaxLength(MAX_NAME_LENGTH, {
      message: `name must be at most ${MAX_NAME_LENGTH} characters.`,
    }),
  ),
  email: TrimmedString.check(
    Schema.isMinLength(1, emailMessage),
    Schema.isMaxLength(MAX_EMAIL_LENGTH, emailMessage),
    Schema.isPattern(EMAIL_PATTERN, emailMessage),
  ),
  journeySlug: Schema.optional(
    Schema.NullOr(
      TrimmedString.check(
        Schema.makeFilter(
          (value) =>
            value.length === 0 || (value.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(value)),
          { message: "journeySlug must be a valid slug." },
        ),
      ),
    ),
  ),
  groupSize: optionalTrimmedString("groupSize", MAX_GROUP_SIZE_LENGTH),
  preferredSeason: optionalTrimmedString("preferredSeason", MAX_PREFERRED_SEASON_LENGTH),
  message: optionalTrimmedString("message", MAX_MESSAGE_LENGTH),
  locale: Schema.optional(Schema.NullOr(TrimmedString)),
  // Spam checks only, never stored. People cannot see `website`, so only bots fill it in.
  website: Schema.String.check(Schema.isMaxLength(0, { message: "website must be empty." })),
  elapsedMs: Schema.Number.check(
    Schema.isInt({ message: "elapsedMs must be an integer." }),
    Schema.isGreaterThanOrEqualTo(MIN_FORM_ELAPSED_MS, {
      message: `elapsedMs must be at least ${MIN_FORM_ELAPSED_MS}.`,
    }),
  ),
});
export type CreateInquiryPayload = typeof CreateInquiryPayloadSchema.Encoded;

export const UpdateInquiryPayloadSchema = Schema.Struct({
  status: Schema.optionalKey(InquiryStatusSchema),
  adminNotes: Schema.optionalKey(
    Schema.String.check(
      Schema.isMaxLength(MAX_ADMIN_NOTES_LENGTH, {
        message: `adminNotes must be at most ${MAX_ADMIN_NOTES_LENGTH} characters.`,
      }),
    ),
  ),
}).check(
  Schema.makeFilter((value) => value.status !== undefined || value.adminNotes !== undefined, {
    message: "At least one of status or adminNotes must be provided.",
  }),
);
export type UpdateInquiryPayload = typeof UpdateInquiryPayloadSchema.Encoded;
