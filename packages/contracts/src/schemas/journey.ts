import * as Schema from "effect/Schema";
import { MAX_SLUG_LENGTH, MIN_SLUG_LENGTH, SLUG_PATTERN } from "../limits.ts";
import {
  imageUrlInput,
  LocalizedTextInputSchema,
  LocalizedTextSchema,
  mediaKeyInput,
  MediaImageSchema,
  NonEmptyTrimmedString,
  TrimmedString,
} from "./common.ts";

export const JourneyStatusSchema = Schema.Literals(["draft", "published", "coming-soon"]);
export type JourneyStatus = typeof JourneyStatusSchema.Type;

const LabelAnchorSchema = Schema.Literals(["start", "middle", "end"]);

/** What callers receive, or send, differs only in how text and images are read. */
interface Parts<
  Text extends Schema.Top,
  Id extends Schema.Top,
  Localized extends Schema.Top,
  Image extends Schema.Top,
> {
  readonly text: Text;
  readonly id: Id;
  readonly localized: Localized;
  readonly image: Image;
}

function defineJourney<
  Text extends Schema.Top,
  Id extends Schema.Top,
  Localized extends Schema.Top,
  Image extends Schema.Top,
>({ text, id, localized, image }: Parts<Text, Id, Localized, Image>) {
  const stop = Schema.Struct({
    id,
    number: localized,
    region: localized,
    title: localized,
    summary: localized,
    golf: localized,
    culture: localized,
    stay: localized,
    image,
  });
  const inclusion = Schema.Struct({ id, title: localized, body: localized });
  const mapStop = Schema.Struct({
    stopId: id,
    x: Schema.Finite,
    y: Schema.Finite,
    labelX: Schema.Finite,
    labelY: Schema.Finite,
    labelAnchor: LabelAnchorSchema,
    progress: Schema.Finite,
  });
  const map = Schema.Struct({
    viewBox: id,
    landmassPath: text,
    islandPaths: Schema.optionalKey(Schema.Array(text)),
    borderPaths: Schema.Array(text),
    coordinateLabels: Schema.optionalKey(
      Schema.Array(
        Schema.Struct({
          x: Schema.Finite,
          y: Schema.Finite,
          text: Schema.String,
          anchor: Schema.optionalKey(LabelAnchorSchema),
        }),
      ),
    ),
    routeCurvePath: text,
    routeLength: Schema.Finite.check(
      Schema.isGreaterThanOrEqualTo(0, {
        message: "map.routeLength must be a non-negative finite number.",
      }),
    ),
    stops: Schema.Array(mapStop),
    ariaLabel: localized,
  });
  const content = {
    region: localized,
    duration: localized,
    season: localized,
    groupSize: localized,
    eyebrow: localized,
    title: localized,
    subtitle: localized,
    summary: localized,
    mapEyebrow: localized,
    mapHeading: localized,
    mapIntro: localized,
    metaTitle: localized,
    metaDescription: localized,
    touristTypes: Schema.Array(text),
    stops: Schema.Array(stop),
    inclusions: Schema.Array(inclusion),
    map,
    coverImage: image,
  };
  return { stop, inclusion, map, content };
}

const received = defineJourney({
  text: Schema.String,
  id: Schema.String,
  localized: LocalizedTextSchema,
  image: Schema.optionalKey(MediaImageSchema),
});

export const JourneySchema = Schema.Struct({
  slug: Schema.String,
  status: JourneyStatusSchema,
  featured: Schema.Boolean,
  ...received.content,
});
export type Journey = typeof JourneySchema.Type;
export type JourneyStop = typeof received.stop.Type;
export type JourneyInclusion = typeof received.inclusion.Type;
export type JourneyMapConfig = typeof received.map.Type;
export type JourneyMapStop = JourneyMapConfig["stops"][number];
export type JourneyMapCoordinateLabel = NonNullable<JourneyMapConfig["coordinateLabels"]>[number];

export const AdminJourneySchema = Schema.Struct({
  ...JourneySchema.fields,
  id: Schema.String,
  sortOrder: Schema.Int,
  createdAt: Schema.String,
  updatedAt: Schema.String,
});
export type AdminJourney = typeof AdminJourneySchema.Type;

export const PublicJourneysResponseSchema = Schema.Struct({
  journeys: Schema.Array(JourneySchema),
});
export const AdminJourneysResponseSchema = Schema.Struct({
  journeys: Schema.Array(AdminJourneySchema),
});
export const AdminJourneyResponseSchema = Schema.Struct({ journey: AdminJourneySchema });

export const MediaImagePayloadSchema = Schema.Struct({
  url: imageUrlInput("url"),
  key: mediaKeyInput("key"),
  alt: Schema.optional(Schema.NullOr(LocalizedTextInputSchema)),
  srcSet: Schema.optional(Schema.NullOr(TrimmedString)),
});

const sent = defineJourney({
  text: TrimmedString,
  id: NonEmptyTrimmedString,
  localized: LocalizedTextInputSchema,
  image: Schema.optional(Schema.NullOr(MediaImagePayloadSchema)),
});

export const JourneyStopPayloadSchema = sent.stop;
export const JourneyInclusionPayloadSchema = sent.inclusion;
export const JourneyMapPayloadSchema = sent.map;

const slugMessage = {
  message: "slug must be 2–80 characters of lowercase alphanumeric segments separated by hyphens.",
};

/** The first invalid field, in this order, decides the message that callers see. */
export const JourneyPayloadSchema = Schema.Struct({
  slug: TrimmedString.check(
    Schema.isMinLength(MIN_SLUG_LENGTH, slugMessage),
    Schema.isMaxLength(MAX_SLUG_LENGTH, slugMessage),
    Schema.isPattern(SLUG_PATTERN, slugMessage),
  ),
  status: JourneyStatusSchema,
  featured: Schema.Boolean,
  sortOrder: Schema.Int,
  ...sent.content,
}).check(
  Schema.makeFilter(
    (value) =>
      value.status !== "draft" ||
      value.title.en.length > 0 ||
      value.title["zh-Hans"].length > 0 ||
      value.title["zh-Hant"].length > 0,
    {
      message: "title must be non-empty in at least one locale (en, zh-Hans, or zh-Hant).",
    },
  ),
  Schema.makeFilter(
    (value) =>
      value.status === "draft" ||
      (value.title.en.length > 0 &&
        value.title["zh-Hans"].length > 0 &&
        value.title["zh-Hant"].length > 0),
    {
      message: "title must be non-empty in en, zh-Hans, and zh-Hant.",
    },
  ),
);
export type JourneyPayload = typeof JourneyPayloadSchema.Encoded;
