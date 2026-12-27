import type { Locale, LocalizedText } from "@albatross/contracts/schemas";

export type {
  Journey,
  JourneyInclusion,
  JourneyMapConfig,
  JourneyMapCoordinateLabel,
  JourneyMapStop,
  JourneyStatus,
  JourneyStop,
  LocalizedText,
  MediaImage,
} from "@albatross/contracts/schemas";

export function getLocalizedText(text: LocalizedText, locale: Locale): string {
  return text[locale];
}
