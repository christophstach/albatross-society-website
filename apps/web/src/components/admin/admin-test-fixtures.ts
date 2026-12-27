import { ACROSS_IBERIA_JOURNEY } from "../../content/journeys/across-iberia";
import type {
  AdminInquiryDto,
  AdminJourneyDto,
  AdminMediaAssetDto,
  AdminSiteMediaSlotDto,
  AdminUserDto,
} from "./types";

export const SAMPLE_USER: AdminUserDto = {
  id: "user-1",
  email: "admin@albatross-society.com",
  name: "Christoph Stach",
  avatarUrl: null,
};

export const SAMPLE_JOURNEY: AdminJourneyDto = {
  ...ACROSS_IBERIA_JOURNEY,
  id: "journey-1",
  sortOrder: 1,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-02T12:00:00.000Z",
};

export const SAMPLE_INQUIRIES: AdminInquiryDto[] = [
  {
    id: "inq-1",
    name: "Claire Lin",
    email: "claire@example.com",
    journeySlug: "across-iberia",
    groupSize: "small-group",
    preferredSeason: "spring",
    message: "Interested in April dates for 6 golfers.",
    locale: "en",
    status: "new",
    adminNotes: "",
    createdAt: "2026-12-02T09:30:00.000Z",
    updatedAt: "2026-12-02T09:30:00.000Z",
    notification: { state: "sent", attempts: 1, lastError: null },
  },
];

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const SAMPLE_ASSET_1: AdminMediaAssetDto = {
  key: "comporta-dunes-1.webp",
  url: "/api/media/comporta-dunes-1.webp",
  contentType: "image/webp",
  size: 131072,
  uploadedAt: "2026-12-03T10:00:00.000Z",
  originalName: "comporta-dunes.webp",
};

export const SAMPLE_ASSET_2: AdminMediaAssetDto = {
  key: "valencia-club-2.jpg",
  url: "/api/media/valencia-club-2.jpg",
  contentType: "image/jpeg",
  size: 245760,
  uploadedAt: "2026-12-03T11:00:00.000Z",
  originalName: "valencia-club.jpg",
};

export const SAMPLE_SITE_SLOTS: AdminSiteMediaSlotDto[] = [
  {
    slot: "home.hero",
    group: "home",
    label: "Home Hero",
    description: "Full-bleed opening photograph on the homepage.",
    image: { url: "/images/hero-iberia-golf.webp" },
    defaultImage: { url: "/images/hero-iberia-golf.webp" },
    isCustomized: false,
  },
  {
    slot: "about.editorial",
    group: "about",
    label: "About — Editorial Feature",
    description: "Editorial feature photograph on the About page.",
    image: { url: "/api/media/comporta-dunes-1.webp", key: "comporta-dunes-1.webp" },
    defaultImage: { url: "/images/iberia-sotogrande-courtyard.webp" },
    isCustomized: true,
    updatedAt: "2026-12-03T12:00:00.000Z",
  },
];
