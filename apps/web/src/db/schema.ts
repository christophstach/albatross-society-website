import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type {
  JourneyInclusion,
  JourneyMapConfig,
  JourneyStop,
  LocalizedText,
  MediaImage,
} from "../content/journeys/types.ts";

export const journeys = sqliteTable(
  "journeys",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    status: text("status", { enum: ["draft", "published", "coming-soon"] })
      .notNull()
      .default("draft"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    region: text("region", { mode: "json" }).$type<LocalizedText>().notNull(),
    duration: text("duration", { mode: "json" }).$type<LocalizedText>().notNull(),
    season: text("season", { mode: "json" }).$type<LocalizedText>().notNull(),
    groupSize: text("group_size", { mode: "json" }).$type<LocalizedText>().notNull(),
    eyebrow: text("eyebrow", { mode: "json" }).$type<LocalizedText>().notNull(),
    title: text("title", { mode: "json" }).$type<LocalizedText>().notNull(),
    subtitle: text("subtitle", { mode: "json" }).$type<LocalizedText>().notNull(),
    summary: text("summary", { mode: "json" }).$type<LocalizedText>().notNull(),
    mapEyebrow: text("map_eyebrow", { mode: "json" }).$type<LocalizedText>().notNull(),
    mapHeading: text("map_heading", { mode: "json" }).$type<LocalizedText>().notNull(),
    mapIntro: text("map_intro", { mode: "json" }).$type<LocalizedText>().notNull(),
    metaTitle: text("meta_title", { mode: "json" }).$type<LocalizedText>().notNull(),
    metaDescription: text("meta_description", { mode: "json" }).$type<LocalizedText>().notNull(),
    touristTypes: text("tourist_types", { mode: "json" }).$type<readonly string[]>().notNull(),
    stops: text("stops", { mode: "json" }).$type<readonly JourneyStop[]>().notNull(),
    inclusions: text("inclusions", { mode: "json" }).$type<readonly JourneyInclusion[]>().notNull(),
    map: text("map", { mode: "json" }).$type<JourneyMapConfig>().notNull(),
    coverImage: text("cover_image", { mode: "json" }).$type<MediaImage | null>(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [uniqueIndex("journeys_slug_unique").on(t.slug)],
);

export const inquiries = sqliteTable("inquiries", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  journeySlug: text("journey_slug"),
  groupSize: text("group_size").notNull(),
  preferredSeason: text("preferred_season").notNull(),
  message: text("message").notNull(),
  locale: text("locale").notNull().default("en"),
  status: text("status", { enum: ["new", "contacted", "archived"] })
    .notNull()
    .default("new"),
  adminNotes: text("admin_notes").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/** One job per inquiry. Holds no customer details, because the email is built from the inquiry. */
export const inquiryNotifications = sqliteTable(
  "inquiry_notifications",
  {
    inquiryId: text("inquiry_id")
      .primaryKey()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    state: text("state", { enum: ["pending", "sending", "sent", "uncertain", "failed"] }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: integer("next_attempt_at", { mode: "timestamp_ms" }).notNull(),
    claimedAt: integer("claimed_at", { mode: "timestamp_ms" }),
    lastError: text("last_error"),
    messageId: text("message_id"),
    sentAt: integer("sent_at", { mode: "timestamp_ms" }),
  },
  (t) => [index("inquiry_notifications_state_next_attempt_at_idx").on(t.state, t.nextAttemptAt)],
);

export const siteMedia = sqliteTable("site_media", {
  slot: text("slot").primaryKey(),
  imageUrl: text("image_url").notNull(),
  imageKey: text("image_key"),
  alt: text("alt", { mode: "json" }).$type<LocalizedText | null>(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export type NewJourneyRow = typeof journeys.$inferInsert;
export type InquiryRow = typeof inquiries.$inferSelect;
export type NewInquiryRow = typeof inquiries.$inferInsert;
export type InquiryStatus = InquiryRow["status"];
export type NotificationState = (typeof inquiryNotifications.$inferSelect)["state"];
export type NewSiteMediaRow = typeof siteMedia.$inferInsert;

export { user, session, account, verification, rateLimit } from "./auth.ts";
