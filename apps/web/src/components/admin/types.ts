import type { Journey } from "../../content/journeys/types";
import type { MediaImage, SiteMediaSlotGroup, SiteMediaSlotId } from "../../content/media";

export interface AdminUserDto {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export type AdminJourneyDto = Omit<Journey, "coverImage"> & {
  readonly id: string;
  readonly sortOrder: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly coverImage?: MediaImage | null;
};

export interface AdminMediaAssetDto {
  readonly key: string;
  readonly url: string;
  readonly contentType: string;
  readonly size: number;
  readonly uploadedAt: string;
  readonly originalName?: string;
}

export interface AdminSiteMediaSlotDto {
  readonly slot: SiteMediaSlotId;
  readonly group: SiteMediaSlotGroup;
  readonly label: string;
  readonly description: string;
  readonly image: MediaImage;
  readonly defaultImage: MediaImage;
  readonly isCustomized: boolean;
  readonly updatedAt?: string;
}

export type AdminInquiryStatus = "new" | "contacted" | "archived";

export interface AdminNotificationDto {
  readonly state: "pending" | "sending" | "sent" | "uncertain" | "failed";
  readonly attempts: number;
  readonly lastError: string | null;
}

export interface AdminInquiryDto {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly journeySlug: string | null;
  readonly groupSize: string;
  readonly preferredSeason: string;
  readonly message: string;
  readonly locale: string;
  readonly status: AdminInquiryStatus;
  readonly adminNotes: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Null for inquiries from before notifications were tracked. */
  readonly notification: AdminNotificationDto | null;
}
