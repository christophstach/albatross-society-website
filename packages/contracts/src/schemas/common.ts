import * as Schema from "effect/Schema";
import { isSafeImageUrl, isValidMediaKey, LOCALES } from "../limits.ts";

export const LocaleSchema = Schema.Literals(LOCALES);
export type Locale = typeof LocaleSchema.Type;

export const LocalizedTextSchema = Schema.Struct({
  en: Schema.String,
  "zh-Hans": Schema.String,
  "zh-Hant": Schema.String,
});
export type LocalizedText = typeof LocalizedTextSchema.Type;

export const MediaImageSchema = Schema.Struct({
  url: Schema.String,
  key: Schema.optionalKey(Schema.String),
  alt: Schema.optionalKey(LocalizedTextSchema),
  srcSet: Schema.optionalKey(Schema.String),
});
export type MediaImage = typeof MediaImageSchema.Type;

export const OkSchema = Schema.Struct({ ok: Schema.Literal(true) });

// Inputs are trimmed. Responses are read exactly as sent.
export const TrimmedString = Schema.String.pipe(Schema.decodeTo(Schema.Trim));
export const NonEmptyTrimmedString = TrimmedString.check(Schema.isMinLength(1));

export const LocalizedTextInputSchema = Schema.Struct({
  en: TrimmedString,
  "zh-Hans": TrimmedString,
  "zh-Hant": TrimmedString,
});

export const imageUrlInput = (field: string) =>
  TrimmedString.check(
    Schema.makeFilter((value) => isSafeImageUrl(value), {
      message: `${field} must be a valid relative /images/ or /api/media/ path, or an https:// URL.`,
    }),
  );

export const mediaKeyInput = (field: string) =>
  Schema.optional(
    Schema.NullOr(
      TrimmedString.check(
        Schema.makeFilter((value) => value.length === 0 || isValidMediaKey(value), {
          message: `${field} is not a valid media key.`,
        }),
      ),
    ),
  );
