import { ACROSS_IBERIA_JOURNEY } from "./across-iberia";
import type { Journey } from "./types";

export const JOURNEYS: readonly Journey[] = [ACROSS_IBERIA_JOURNEY];

export function getPublishedJourneys(): readonly Journey[] {
  return JOURNEYS.filter((journey) => journey.status === "published");
}

export function getFeaturedJourneys(): readonly Journey[] {
  return JOURNEYS.filter((journey) => journey.status === "published" && journey.featured);
}

export function getJourneyBySlug(slug: string): Journey | undefined {
  return JOURNEYS.find((journey) => journey.status === "published" && journey.slug === slug);
}

export function getPublishedJourneySlugs(): readonly string[] {
  return getPublishedJourneys().map((journey) => journey.slug);
}

export { ACROSS_IBERIA_JOURNEY } from "./across-iberia";
export {
  getLocalizedText,
  type Journey,
  type JourneyInclusion,
  type JourneyMapConfig,
  type JourneyMapStop,
  type JourneyStatus,
  type JourneyStop,
  type LocalizedText,
} from "./types";
