import {
  isInquiryCreatedResponse,
  isPublicJourneysResponse,
  isPublicSiteMediaResponse,
} from "@albatross/contracts/guards";
import type { CreateInquiryPayload } from "@albatross/contracts/schemas";
import { callApi } from "./request.ts";

// Used on public pages, so responses are checked without the Schema runtime.
export const publicApi = {
  listJourneys: () => callApi("listPublicJourneys", isPublicJourneysResponse),
  getSiteMedia: () => callApi("getPublicSiteMedia", isPublicSiteMediaResponse),
  createInquiry: (payload: CreateInquiryPayload) =>
    callApi("createInquiry", isInquiryCreatedResponse, { payload }),
};
