import * as Result from "effect/Result";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "@albatross/web/content/journeys";
import { inquiries, journeys, siteMedia } from "../db/schema.ts";
import { StorageUnavailableError } from "./errors.ts";
import { InquiryRecordSchema } from "./inquiries.ts";
import { JourneyRecordSchema } from "./journeys.ts";
import { recordDecoder } from "./records.ts";
import { SiteMediaRecordSchema } from "./siteMedia.ts";

const now = new Date("2026-06-01T12:00:00.000Z");
const dates = { createdAt: now, updatedAt: now };

/** The row as SQLite stores it, with JSON columns as text. */
function journeyRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const stored = Object.entries(ACROSS_IBERIA_JOURNEY).map(([key, value]): [string, unknown] => [
    key,
    typeof value === "object" ? JSON.stringify(value) : value,
  ]);
  return {
    ...Object.fromEntries(stored),
    id: "journey-1",
    sortOrder: 0,
    coverImage: null,
    ...dates,
    ...overrides,
  };
}

const inquiryRow = {
  id: "inq-1",
  name: "Jane Golfer",
  email: "jane@example.com",
  journeySlug: null,
  groupSize: "",
  preferredSeason: "",
  message: "",
  locale: "en",
  status: "new",
  adminNotes: "",
  ...dates,
};

const siteMediaRow = {
  slot: "home.hero",
  imageUrl: "/images/hero-iberia-golf.webp",
  imageKey: null,
  alt: null,
  updatedAt: now,
};

const decodeJourney = recordDecoder(journeys, "id", JourneyRecordSchema);
const decodeInquiry = recordDecoder(inquiries, "id", InquiryRecordSchema);
const decodeSiteMedia = recordDecoder(siteMedia, "slot", SiteMediaRecordSchema);

describe("stored rows", () => {
  const log = vi.fn<(message: string, details: unknown) => void>();
  beforeEach(() => {
    log.mockReset();
    vi.spyOn(console, "error").mockImplementation(log);
  });

  it("reads the built-in journey back unchanged", () => {
    expect(Result.getOrThrow(decodeJourney(journeyRow()))).toMatchObject(ACROSS_IBERIA_JOURNEY);
  });

  it("reads journeys written by earlier releases", () => {
    // The first seed had no map islands or labels, and drafts may have one title only.
    const { islandPaths: _islands, coordinateLabels: _labels, ...map } = ACROSS_IBERIA_JOURNEY.map;
    const title = { en: "Draft", "zh-Hans": "", "zh-Hant": "" };
    const row = journeyRow({
      status: "draft",
      map: JSON.stringify(map),
      title: JSON.stringify(title),
      stops: "[]",
      coverImage: "null",
    });

    expect(Result.getOrThrow(decodeJourney(row))).toMatchObject({ map, title, coverImage: null });
  });

  it("reads inquiries with a retired locale and site media with or without alt text", () => {
    const alt = { en: "Coast", "zh-Hans": "海岸", "zh-Hant": "海岸" };

    expect(Result.isSuccess(decodeInquiry({ ...inquiryRow, locale: "fr" }))).toBe(true);
    expect(Result.getOrThrow(decodeSiteMedia(siteMediaRow)).alt).toBeNull();
    expect(
      Result.getOrThrow(decodeSiteMedia({ ...siteMediaRow, alt: JSON.stringify(alt) })).alt,
    ).toEqual(alt);
  });

  it.each([
    ["broken JSON", { title: '{"en":"private' }],
    ["a missing translation", { title: '{"en":"private"}' }],
    ["a wrong JSON type", { stops: '"private"' }],
    ["an unsafe image", { coverImage: '{"url":"javascript:private"}' }],
    ["an unknown status", { status: "private" }],
    ["an invalid date", { createdAt: new Date("private") }],
  ])("rejects a journey with %s and logs only its table and id", (_case, override) => {
    const result = decodeJourney(journeyRow(override));

    expect(Result.isFailure(result) && result.failure).toBeInstanceOf(StorageUnavailableError);
    expect(JSON.stringify(result)).not.toContain("private");
    expect(log.mock.calls).toEqual([
      ["Stored row could not be read.", { table: "journeys", id: "journey-1" }],
    ]);
  });

  it("rejects malformed inquiries and site media", () => {
    expect(Result.isFailure(decodeInquiry({ ...inquiryRow, status: "lost" }))).toBe(true);
    expect(Result.isFailure(decodeSiteMedia({ ...siteMediaRow, alt: "{}" }))).toBe(true);
    expect(log.mock.calls.map(([, details]) => details)).toEqual([
      { table: "inquiries", id: "inq-1" },
      { table: "site_media", id: "home.hero" },
    ]);
  });
});
