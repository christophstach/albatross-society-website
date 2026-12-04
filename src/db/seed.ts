import { ACROSS_IBERIA_JOURNEY } from "../content/journeys/across-iberia.ts";
import type { AppDb } from "./client.ts";
import { journeys } from "./schema.ts";

export async function ensureSeededJourneys(db: AppDb): Promise<void> {
  const existing = await db.select({ id: journeys.id }).from(journeys).limit(1);
  if (existing.length > 0) {
    return;
  }

  const now = new Date();

  await db
    .insert(journeys)
    .values({
      id: ACROSS_IBERIA_JOURNEY.slug,
      slug: ACROSS_IBERIA_JOURNEY.slug,
      status: ACROSS_IBERIA_JOURNEY.status,
      featured: ACROSS_IBERIA_JOURNEY.featured,
      sortOrder: 0,
      region: ACROSS_IBERIA_JOURNEY.region,
      duration: ACROSS_IBERIA_JOURNEY.duration,
      season: ACROSS_IBERIA_JOURNEY.season,
      groupSize: ACROSS_IBERIA_JOURNEY.groupSize,
      eyebrow: ACROSS_IBERIA_JOURNEY.eyebrow,
      title: ACROSS_IBERIA_JOURNEY.title,
      subtitle: ACROSS_IBERIA_JOURNEY.subtitle,
      summary: ACROSS_IBERIA_JOURNEY.summary,
      mapEyebrow: ACROSS_IBERIA_JOURNEY.mapEyebrow,
      mapHeading: ACROSS_IBERIA_JOURNEY.mapHeading,
      mapIntro: ACROSS_IBERIA_JOURNEY.mapIntro,
      metaTitle: ACROSS_IBERIA_JOURNEY.metaTitle,
      metaDescription: ACROSS_IBERIA_JOURNEY.metaDescription,
      touristTypes: ACROSS_IBERIA_JOURNEY.touristTypes,
      stops: ACROSS_IBERIA_JOURNEY.stops,
      inclusions: ACROSS_IBERIA_JOURNEY.inclusions,
      map: ACROSS_IBERIA_JOURNEY.map,
      coverImage: ACROSS_IBERIA_JOURNEY.coverImage ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
}
