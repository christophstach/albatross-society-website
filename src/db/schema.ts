import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type {
  JourneyInclusion,
  JourneyMapConfig,
  JourneyStop,
  LocalizedText,
} from "../content/journeys/types.ts";

export const journeys = sqliteTable("journeys", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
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
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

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

export const adminUsers = sqliteTable("admin_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  googleSub: text("google_sub").notNull().unique(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  lastLoginAt: integer("last_login_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export const adminSessions = sqliteTable("admin_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => adminUsers.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export type JourneyRow = typeof journeys.$inferSelect;
export type NewJourneyRow = typeof journeys.$inferInsert;
export type InquiryRow = typeof inquiries.$inferSelect;
export type NewInquiryRow = typeof inquiries.$inferInsert;
export type InquiryStatus = InquiryRow["status"];
export type AdminUserRow = typeof adminUsers.$inferSelect;
export type NewAdminUserRow = typeof adminUsers.$inferInsert;
export type AdminSessionRow = typeof adminSessions.$inferSelect;
export type NewAdminSessionRow = typeof adminSessions.$inferInsert;
