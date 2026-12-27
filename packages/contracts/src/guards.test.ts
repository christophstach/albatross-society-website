import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { fixture } from "./fixtures.mock.ts";
import {
  isFailureBody,
  isInquiryCreatedResponse,
  isMediaImage,
  isPublicJourneysResponse,
} from "./guards.ts";
import { FailureBodySchema } from "./schemas/failure.ts";
import {
  InquiryCreatedResponseSchema,
  MediaImageSchema,
  PublicJourneysResponseSchema,
} from "./schemas/index.ts";

const REPLACEMENTS = [null, "text", "", 1, -1, true, false, [], {}, [null], "draft", "end"];

/** Every version of a value with one part removed, added or replaced by something else. */
function* mutations(value: unknown): Generator {
  yield* REPLACEMENTS;
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      for (const changed of mutations(item)) yield value.with(index, changed);
    }
  } else if (typeof value === "object" && value !== null) {
    yield { ...value, addedLater: true };
    for (const [key, item] of Object.entries(value)) {
      yield Object.fromEntries(Object.entries(value).filter(([name]) => name !== key));
      for (const changed of mutations(item)) yield { ...value, [key]: changed };
    }
  }
}

const { json: journeys } = fixture("listPublicJourneys", "without drafts").response;
const { json: inquiry } = fixture("createInquiry", "created").response;
const { json: failure } = fixture("createInquiry", "too fast").response;
const image = {
  url: "/images/a.webp",
  key: "a.webp",
  alt: { en: "A", "zh-Hans": "B", "zh-Hant": "C" },
  srcSet: "/images/a.webp 640w",
};

describe("guards for public pages", () => {
  it.each([
    ["journeys", isPublicJourneysResponse, PublicJourneysResponseSchema, journeys],
    ["inquiry", isInquiryCreatedResponse, InquiryCreatedResponseSchema, inquiry],
    ["image", isMediaImage, MediaImageSchema, image],
    ["failure", isFailureBody, FailureBodySchema, failure],
  ] as const)("agrees with the %s schema about every change", (_name, guard, schema, valid) => {
    const matchesSchema = Schema.is(schema);
    expect(guard(valid)).toBe(true);
    expect(matchesSchema(valid)).toBe(true);

    const answers = { accepted: 0, rejected: 0 };
    for (const changed of mutations(valid)) {
      const accepted = guard(changed);
      if (accepted !== matchesSchema(changed)) {
        throw new Error(`Guard says ${accepted} about ${JSON.stringify(changed)}`);
      }
      answers[accepted ? "accepted" : "rejected"] += 1;
    }
    expect(answers.accepted).toBeGreaterThan(0);
    expect(answers.rejected).toBeGreaterThan(10);
  });
});
