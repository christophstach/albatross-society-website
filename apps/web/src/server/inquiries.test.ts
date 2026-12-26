import { describe, expect, it } from "vitest";
import { validateCreateInquiryInput, validateUpdateInquiryInput } from "./inquiries.ts";

describe("src/server/inquiries", () => {
  describe("validateCreateInquiryInput", () => {
    it("accepts a full valid inquiry payload", () => {
      const result = validateCreateInquiryInput({
        name: "  Jane Golfer  ",
        email: "  jane@example.com ",
        journeySlug: "across-iberia",
        groupSize: "4 golfers",
        preferredSeason: "Autumn 2026",
        message: "Looking forward to hearing from you.",
        locale: "zh-Hant",
      });

      expect(result).toEqual({
        ok: true,
        data: {
          name: "Jane Golfer",
          email: "jane@example.com",
          journeySlug: "across-iberia",
          groupSize: "4 golfers",
          preferredSeason: "Autumn 2026",
          message: "Looking forward to hearing from you.",
          locale: "zh-Hant",
        },
      });
    });

    it("applies defaults for optional fields and unsupported locales", () => {
      const result = validateCreateInquiryInput({
        name: "Alex",
        email: "alex@example.com",
        locale: "fr-FR",
      });

      expect(result).toEqual({
        ok: true,
        data: {
          name: "Alex",
          email: "alex@example.com",
          journeySlug: null,
          groupSize: "",
          preferredSeason: "",
          message: "",
          locale: "en",
        },
      });
    });

    it("rejects non-object payloads", () => {
      expect(validateCreateInquiryInput(null).ok).toBe(false);
      expect(validateCreateInquiryInput([]).ok).toBe(false);
      expect(validateCreateInquiryInput("invalid").ok).toBe(false);
    });

    it("rejects invalid name and email values", () => {
      expect(validateCreateInquiryInput({ name: "   ", email: "a@b.com" }).ok).toBe(false);
      expect(validateCreateInquiryInput({ name: "a".repeat(121), email: "a@b.com" }).ok).toBe(
        false,
      );
      expect(validateCreateInquiryInput({ name: "Jane", email: "not-an-email" }).ok).toBe(false);
      expect(
        validateCreateInquiryInput({ name: "Jane", email: `${"a".repeat(195)}@b.com` }).ok,
      ).toBe(false);
    });

    it("rejects invalid optional field formats and lengths", () => {
      expect(
        validateCreateInquiryInput({
          name: "Jane",
          email: "jane@example.com",
          journeySlug: "INVALID SLUG",
        }).ok,
      ).toBe(false);

      expect(
        validateCreateInquiryInput({
          name: "Jane",
          email: "jane@example.com",
          groupSize: "x".repeat(81),
        }).ok,
      ).toBe(false);

      expect(
        validateCreateInquiryInput({
          name: "Jane",
          email: "jane@example.com",
          preferredSeason: "x".repeat(121),
        }).ok,
      ).toBe(false);

      expect(
        validateCreateInquiryInput({
          name: "Jane",
          email: "jane@example.com",
          message: "x".repeat(4001),
        }).ok,
      ).toBe(false);

      expect(
        validateCreateInquiryInput({
          name: "Jane",
          email: "jane@example.com",
          locale: 123,
        }).ok,
      ).toBe(false);
    });
  });

  describe("validateUpdateInquiryInput", () => {
    it("accepts valid status and/or adminNotes updates", () => {
      expect(validateUpdateInquiryInput({ status: "contacted" })).toEqual({
        ok: true,
        data: { status: "contacted" },
      });
      expect(validateUpdateInquiryInput({ adminNotes: "Sent proposal" })).toEqual({
        ok: true,
        data: { adminNotes: "Sent proposal" },
      });
      expect(validateUpdateInquiryInput({ status: "archived", adminNotes: "Closed" })).toEqual({
        ok: true,
        data: { status: "archived", adminNotes: "Closed" },
      });
    });

    it("rejects empty or invalid update payloads", () => {
      expect(validateUpdateInquiryInput(null).ok).toBe(false);
      expect(validateUpdateInquiryInput({}).ok).toBe(false);
      expect(validateUpdateInquiryInput({ status: "pending" }).ok).toBe(false);
      expect(validateUpdateInquiryInput({ adminNotes: 123 }).ok).toBe(false);
      expect(validateUpdateInquiryInput({ adminNotes: "x".repeat(4001) }).ok).toBe(false);
    });
  });
});
