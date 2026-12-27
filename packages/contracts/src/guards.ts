/**
 * Checks for the responses that public pages read, without the Schema runtime. That runtime adds
 * about 28 KiB compressed, and visitors may download at most 15 KiB for this. The types come from
 * the schemas, and `guards.test.ts` compares every answer with them.
 */
import type { Journey, LocalizedText, MediaImage } from "./schemas/index.ts";

type Guard<T> = (value: unknown) => value is T;
type Guarded<G> = G extends Guard<infer T> ? T : never;

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text: Guard<string> = (value) => typeof value === "string";
const flag: Guard<boolean> = (value) => typeof value === "boolean";
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const oneOf =
  <const T extends string>(...options: readonly T[]): Guard<T> =>
  (value): value is T =>
    options.some((option) => option === value);

const list =
  <T>(item: Guard<T>): Guard<readonly T[]> =>
  (value): value is readonly T[] =>
    Array.isArray(value) && value.every((entry) => item(entry));

type Fields = Readonly<Record<string, Guard<unknown>>>;
type RequiredFields<F extends Fields> = { readonly [K in keyof F]: Guarded<F[K]> };
type OptionalFields<F extends Fields> = { readonly [K in keyof F]?: Guarded<F[K]> };

/** Extra fields are allowed, so a newer server can add some. */
const object =
  <R extends Fields, O extends Fields = Fields>(
    required: R,
    optional?: O,
  ): Guard<RequiredFields<R> & OptionalFields<O>> =>
  (value): value is RequiredFields<R> & OptionalFields<O> =>
    isRecord(value) &&
    Object.entries(required).every(([key, guard]) => guard(value[key])) &&
    Object.entries(optional ?? {}).every(([key, guard]) => !(key in value) || guard(value[key]));

const localized: Guard<LocalizedText> = object({ en: text, "zh-Hans": text, "zh-Hant": text });

export const isMediaImage: Guard<MediaImage> = object(
  { url: text },
  { key: text, alt: localized, srcSet: text },
);

const anchor = oneOf("start", "middle", "end");

const isJourney: Guard<Journey> = object(
  {
    slug: text,
    status: oneOf("draft", "published", "coming-soon"),
    featured: flag,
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
    touristTypes: list(text),
    stops: list(
      object(
        {
          id: text,
          number: localized,
          region: localized,
          title: localized,
          summary: localized,
          golf: localized,
          culture: localized,
          stay: localized,
        },
        { image: isMediaImage },
      ),
    ),
    inclusions: list(object({ id: text, title: localized, body: localized })),
    map: object(
      {
        viewBox: text,
        landmassPath: text,
        borderPaths: list(text),
        routeCurvePath: text,
        routeLength: (value): value is number => finite(value) && value >= 0,
        stops: list(
          object({
            stopId: text,
            x: finite,
            y: finite,
            labelX: finite,
            labelY: finite,
            labelAnchor: anchor,
            progress: finite,
          }),
        ),
        ariaLabel: localized,
      },
      {
        islandPaths: list(text),
        coordinateLabels: list(object({ x: finite, y: finite, text }, { anchor })),
      },
    ),
  },
  { coverImage: isMediaImage },
);

/** Also checks the snapshot embedded in the page, which is the same list. */
export const isJourneyList: Guard<readonly Journey[]> = list(isJourney);

export const isPublicJourneysResponse = object({ journeys: isJourneyList });

/** Slots are checked one by one with `isMediaImage`, so one bad slot does not hide the others. */
export const isPublicSiteMediaResponse = object({ slots: isRecord });

export const isInquiryCreatedResponse = object({
  ok: (value): value is true => value === true,
  id: text,
});

export const isFailureBody = object({ error: text });
