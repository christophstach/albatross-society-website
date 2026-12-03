import type { Journey } from "../../content/journeys/types";

export interface AdminUserDto {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export type AdminJourneyDto = Journey & {
  readonly id: string;
  readonly sortOrder: number;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type AdminInquiryStatus = "new" | "contacted" | "archived";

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
}
