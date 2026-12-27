import type { OperationName } from "@albatross/contracts/operations";
import {
  AdminJourneyResponseSchema,
  AdminJourneysResponseSchema,
  CurrentAdminResponseSchema,
  InquiriesResponseSchema,
  InquiryResponseSchema,
  LogoutResponseSchema,
  MediaAssetResponseSchema,
  MediaAssetsResponseSchema,
  MediaDeletedResponseSchema,
  OkSchema,
  SignInResponseSchema,
  SiteMediaSlotResponseSchema,
  SiteMediaSlotsResponseSchema,
  type JourneyPayload,
  type SiteMediaPayload,
  type SiteMediaSlotId,
  type UpdateInquiryPayload,
} from "@albatross/contracts/schemas";
import * as Schema from "effect/Schema";
import { returnToSignIn } from "./admin-failure.ts";
import { callApi, type ApiRequest } from "./request.ts";

// Response schemas change nothing while reading, so checking a value is enough.
const operation = <T>(name: OperationName, schema: Schema.Codec<T, T>) => {
  const isExpected = Schema.is(schema);
  return async (request: ApiRequest = {}) => {
    const result = await callApi(name, isExpected, { credentials: "same-origin", ...request });
    // Unsaved work is safe, because editors ask before the page is left.
    if (!result.ok && result.failure.name === "Unauthorized") returnToSignIn();
    return result;
  };
};

const getCurrentAdmin = operation("getCurrentAdmin", CurrentAdminResponseSchema);
const signIn = operation("signInWithGoogle", SignInResponseSchema);
const logout = operation("logout", LogoutResponseSchema);
const listInquiries = operation("listInquiries", InquiriesResponseSchema);
const updateInquiry = operation("updateInquiry", InquiryResponseSchema);
const deleteInquiry = operation("deleteInquiry", OkSchema);
const listJourneys = operation("listJourneys", AdminJourneysResponseSchema);
const createJourney = operation("createJourney", AdminJourneyResponseSchema);
const getJourney = operation("getJourney", AdminJourneyResponseSchema);
const updateJourney = operation("updateJourney", AdminJourneyResponseSchema);
const deleteJourney = operation("deleteJourney", OkSchema);
const listMedia = operation("listMedia", MediaAssetsResponseSchema);
const uploadMedia = operation("uploadMedia", MediaAssetResponseSchema);
const deleteMedia = operation("deleteMedia", MediaDeletedResponseSchema);
const listSiteMedia = operation("listSiteMedia", SiteMediaSlotsResponseSchema);
const updateSiteMedia = operation("updateSiteMedia", SiteMediaSlotResponseSchema);
const resetSiteMedia = operation("resetSiteMedia", SiteMediaSlotResponseSchema);

// Loads the Schema runtime, so public pages must not import this file.
export const adminApi = {
  getCurrentAdmin: (signal: AbortSignal) => getCurrentAdmin({ signal }),
  /** `search` may name the inquiry to open afterwards. */
  signIn: (search: string) => signIn({ search, redirect: "error" }),
  logout: () => logout(),

  listInquiries: (signal: AbortSignal) => listInquiries({ signal }),
  updateInquiry: (id: string, payload: UpdateInquiryPayload) =>
    updateInquiry({ params: { id }, payload }),
  deleteInquiry: (id: string) => deleteInquiry({ params: { id } }),

  listJourneys: (signal: AbortSignal) => listJourneys({ signal }),
  createJourney: (payload: JourneyPayload) => createJourney({ payload }),
  getJourney: (slug: string, signal: AbortSignal) => getJourney({ params: { slug }, signal }),
  updateJourney: (slug: string, payload: JourneyPayload) =>
    updateJourney({ params: { slug }, payload }),
  deleteJourney: (slug: string) => deleteJourney({ params: { slug } }),

  listMedia: () => listMedia(),
  uploadMedia: (file: File) => {
    const payload = new FormData();
    payload.append("file", file);
    return uploadMedia({ payload });
  },
  deleteMedia: (key: string) => deleteMedia({ params: { key } }),

  listSiteMedia: () => listSiteMedia(),
  updateSiteMedia: (slot: SiteMediaSlotId, payload: SiteMediaPayload) =>
    updateSiteMedia({ params: { slot }, payload }),
  resetSiteMedia: (slot: SiteMediaSlotId) => resetSiteMedia({ params: { slot } }),
};
