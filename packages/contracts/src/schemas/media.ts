import * as Schema from "effect/Schema";
import {
  imageUrlInput,
  LocalizedTextInputSchema,
  mediaKeyInput,
  MediaImageSchema,
} from "./common.ts";

export const MediaAssetSchema = Schema.Struct({
  key: Schema.String,
  url: Schema.String,
  contentType: Schema.String,
  size: Schema.Int,
  uploadedAt: Schema.String,
  originalName: Schema.optionalKey(Schema.String),
});
export type MediaAsset = typeof MediaAssetSchema.Type;

export const MediaAssetsResponseSchema = Schema.Struct({ assets: Schema.Array(MediaAssetSchema) });
export const MediaAssetResponseSchema = Schema.Struct({ asset: MediaAssetSchema });
export const MediaDeletedResponseSchema = Schema.Struct({
  deleted: Schema.Literal(true),
  key: Schema.String,
});

export const SiteMediaSlotIdSchema = Schema.Literals([
  "home.hero",
  "home.featured",
  "home.pillar.golf",
  "home.pillar.culture",
  "home.pillar.gastronomy",
  "home.pillar.hospitality",
  "experiences.golf",
  "experiences.culture",
  "experiences.gastronomy",
  "experiences.hospitality",
  "about.editorial",
]);
export type SiteMediaSlotId = typeof SiteMediaSlotIdSchema.Type;

const SiteMediaSlotGroupSchema = Schema.Literals(["home", "experiences", "about"]);
export type SiteMediaSlotGroup = typeof SiteMediaSlotGroupSchema.Type;

export const SiteMediaSlotSchema = Schema.Struct({
  slot: SiteMediaSlotIdSchema,
  group: SiteMediaSlotGroupSchema,
  label: Schema.String,
  description: Schema.String,
  image: MediaImageSchema,
  defaultImage: MediaImageSchema,
  isCustomized: Schema.Boolean,
  updatedAt: Schema.optionalKey(Schema.String),
});
export type SiteMediaSlot = typeof SiteMediaSlotSchema.Type;

export const SiteMediaSlotsResponseSchema = Schema.Struct({
  slots: Schema.Array(SiteMediaSlotSchema),
});
export const SiteMediaSlotResponseSchema = Schema.Struct({ slot: SiteMediaSlotSchema });
export const PublicSiteMediaResponseSchema = Schema.Struct({
  slots: Schema.Record(SiteMediaSlotIdSchema, MediaImageSchema),
});

export const SiteMediaPayloadSchema = Schema.Struct({
  imageUrl: imageUrlInput("imageUrl"),
  imageKey: mediaKeyInput("imageKey"),
  alt: Schema.optional(Schema.NullOr(LocalizedTextInputSchema)),
});
export type SiteMediaPayload = typeof SiteMediaPayloadSchema.Encoded;
