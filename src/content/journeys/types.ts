import type { Locale } from "../../i18n";
import type { MediaImage } from "../media";

export type { MediaImage } from "../media";

export type LocalizedText = Readonly<Record<Locale, string>>;

export type JourneyStatus = "draft" | "published" | "coming-soon";

export interface JourneyStop {
  readonly id: string;
  readonly number: LocalizedText;
  readonly region: LocalizedText;
  readonly title: LocalizedText;
  readonly summary: LocalizedText;
  readonly golf: LocalizedText;
  readonly culture: LocalizedText;
  readonly stay: LocalizedText;
  readonly image?: MediaImage;
}

export interface JourneyInclusion {
  readonly id: string;
  readonly title: LocalizedText;
  readonly body: LocalizedText;
}

export interface JourneyMapStop {
  readonly stopId: string;
  readonly x: number;
  readonly y: number;
  readonly labelX: number;
  readonly labelY: number;
  readonly labelAnchor: "start" | "middle" | "end";
  readonly progress: number;
}

export interface JourneyMapCoordinateLabel {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly anchor?: "start" | "middle" | "end";
}

export interface JourneyMapConfig {
  readonly viewBox: string;
  readonly landmassPath: string;
  readonly islandPaths?: readonly string[];
  readonly borderPaths: readonly string[];
  readonly coordinateLabels?: readonly JourneyMapCoordinateLabel[];
  readonly routeCurvePath: string;
  readonly routeLength: number;
  readonly stops: readonly JourneyMapStop[];
  readonly ariaLabel: LocalizedText;
}

export interface Journey {
  readonly slug: string;
  readonly status: JourneyStatus;
  readonly featured: boolean;
  readonly region: LocalizedText;
  readonly duration: LocalizedText;
  readonly season: LocalizedText;
  readonly groupSize: LocalizedText;
  readonly eyebrow: LocalizedText;
  readonly title: LocalizedText;
  readonly subtitle: LocalizedText;
  readonly summary: LocalizedText;
  readonly mapEyebrow: LocalizedText;
  readonly mapHeading: LocalizedText;
  readonly mapIntro: LocalizedText;
  readonly metaTitle: LocalizedText;
  readonly metaDescription: LocalizedText;
  readonly touristTypes: readonly string[];
  readonly stops: readonly JourneyStop[];
  readonly inclusions: readonly JourneyInclusion[];
  readonly map: JourneyMapConfig;
  readonly coverImage?: MediaImage;
}

export function getLocalizedText(text: LocalizedText, locale: Locale): string {
  return text[locale];
}
