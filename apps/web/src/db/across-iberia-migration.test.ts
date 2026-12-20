// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys/across-iberia.ts";

const migration = (name: string) => readFileSync(`drizzle/${name}`, "utf8");
const upgrade = "0006_refresh_across_iberia_copy.sql";

function setupDbBeforeUpgrade(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync("drizzle").toSorted()) {
    if (file.endsWith(".sql") && file < upgrade) {
      db.exec(migration(file));
    }
  }
  return db;
}

describe("0006_refresh_across_iberia_copy migration", () => {
  it("succeeds cleanly on an empty database", () => {
    const db = setupDbBeforeUpgrade();
    try {
      db.exec(migration(upgrade));
      expect(db.prepare("SELECT * FROM journeys").all()).toEqual([]);
    } finally {
      db.close();
    }
  });

  it("refreshes the legacy across-iberia seed row while preserving cover_image and metadata", () => {
    const db = setupDbBeforeUpgrade();
    try {
      const legacySummary = JSON.stringify({
        en: "Every Albatross Society itinerary is privately composed—anchored by our four-chapter passage from Lisbon's Atlantic headlands to Valencia's Mediterranean shore.",
        "zh-Hans": "每一趟 Albatross Society 行程都为您私人定制",
        "zh-Hant": "每一趟 Albatross Society 行程都為您私人訂製",
      });
      const coverImage = JSON.stringify({
        url: "https://example.com/custom-cover.jpg",
        alt: { en: "Custom cover", "zh-Hans": "封面", "zh-Hant": "封面" },
      });

      db.prepare(
        `INSERT INTO journeys (
          id, slug, status, featured, sort_order,
          region, duration, season, group_size, eyebrow, title, subtitle, summary,
          map_eyebrow, map_heading, map_intro, meta_title, meta_description,
          tourist_types, stops, inclusions, map, cover_image, created_at, updated_at
        ) VALUES (
          'across-iberia', 'across-iberia', 'published', 1, 0,
          '{}', '{}', '{}', '{}', '{}', '{}', '{}', ?,
          '{}', '{}', '{}', '{}', '{}',
          '[]', '[]', '[]', '{}', ?, 1700000000000, 1700000000000
        )`,
      ).run(legacySummary, coverImage);

      db.exec(migration(upgrade));

      const row = db.prepare("SELECT * FROM journeys WHERE slug = 'across-iberia'").get() as Record<
        string,
        unknown
      >;

      expect(JSON.parse(String(row.summary))).toEqual(ACROSS_IBERIA_JOURNEY.summary);
      expect(JSON.parse(String(row.subtitle))).toEqual(ACROSS_IBERIA_JOURNEY.subtitle);
      expect(JSON.parse(String(row.duration))).toEqual(ACROSS_IBERIA_JOURNEY.duration);
      expect(JSON.parse(String(row.season))).toEqual(ACROSS_IBERIA_JOURNEY.season);
      expect(JSON.parse(String(row.group_size))).toEqual(ACROSS_IBERIA_JOURNEY.groupSize);
      expect(JSON.parse(String(row.stops))).toEqual(ACROSS_IBERIA_JOURNEY.stops);
      expect(JSON.parse(String(row.inclusions))).toEqual(ACROSS_IBERIA_JOURNEY.inclusions);
      expect(JSON.parse(String(row.map))).toEqual(ACROSS_IBERIA_JOURNEY.map);
      expect(row.cover_image).toBe(coverImage);
      expect(row.created_at).toBe(1700000000000);
      expect(Number(row.updated_at)).toBeGreaterThan(1700000000000);
    } finally {
      db.close();
    }
  });

  it("preserves custom admin edits to across-iberia", () => {
    const db = setupDbBeforeUpgrade();
    try {
      const customSummary = JSON.stringify({
        en: "My bespoke admin summary written by hand.",
        "zh-Hans": "手动编写的简介。",
        "zh-Hant": "手動編寫的簡介。",
      });

      db.prepare(
        `INSERT INTO journeys (
          id, slug, status, featured, sort_order,
          region, duration, season, group_size, eyebrow, title, subtitle, summary,
          map_eyebrow, map_heading, map_intro, meta_title, meta_description,
          tourist_types, stops, inclusions, map, cover_image, created_at, updated_at
        ) VALUES (
          'across-iberia', 'across-iberia', 'published', 1, 0,
          '{}', '{}', '{}', '{}', '{}', '{}', '{}', ?,
          '{}', '{}', '{}', '{}', '{}',
          '[]', '[]', '[]', '{}', NULL, 1700000000000, 1700000000000
        )`,
      ).run(customSummary);

      db.exec(migration(upgrade));

      const row = db
        .prepare("SELECT summary, updated_at FROM journeys WHERE slug = 'across-iberia'")
        .get() as Record<string, unknown>;

      expect(row.summary).toBe(customSummary);
      expect(row.updated_at).toBe(1700000000000);
    } finally {
      db.close();
    }
  });
});

describe("0007_rename_featured_journey_eyebrow migration", () => {
  it("renames the Flagship Route eyebrow to Featured Journey", () => {
    const db = setupDbBeforeUpgrade();
    try {
      db.exec(migration(upgrade));
      db.prepare(
        `INSERT INTO journeys (
          id, slug, status, featured, sort_order,
          region, duration, season, group_size, eyebrow, title, subtitle, summary,
          map_eyebrow, map_heading, map_intro, meta_title, meta_description,
          tourist_types, stops, inclusions, map, cover_image, created_at, updated_at
        ) VALUES (
          'across-iberia', 'across-iberia', 'published', 1, 0,
          '{}', '{}', '{}', '{}', '{"en":"Flagship Route","zh-Hans":"核心路线","zh-Hant":"核心路線"}', '{}', '{}', '{}',
          '{}', '{}', '{}', '{}', '{}',
          '[]', '[]', '[]', '{}', NULL, 1700000000000, 1700000000000
        )`,
      ).run();

      db.exec(migration("0007_rename_featured_journey_eyebrow.sql"));

      const row = db
        .prepare("SELECT eyebrow FROM journeys WHERE slug = 'across-iberia'")
        .get() as Record<string, unknown>;

      expect(JSON.parse(String(row.eyebrow))).toEqual(ACROSS_IBERIA_JOURNEY.eyebrow);
    } finally {
      db.close();
    }
  });
});
