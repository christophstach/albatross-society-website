import type { APIEvent, APIHandler } from "filesystem-routing/api";
import { isSiteMediaSlotId } from "../../../../content/media.ts";
import { requireAdmin } from "../../../../server/auth.ts";
import {
  resetSiteMediaSlot,
  upsertSiteMediaSlot,
  validateSiteMediaInput,
} from "../../../../server/siteMedia.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function extractSlotParam(event: APIEvent): string {
  return event.params?.slot?.trim() ?? "";
}

export const PUT: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const rawSlot = extractSlotParam(event);
  if (!isSiteMediaSlotId(rawSlot)) {
    return Response.json(
      { error: "Invalid site media slot." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await event.request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const validation = validateSiteMediaInput(body);
  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const slot = await upsertSiteMediaSlot(auth.db, rawSlot, validation.data);
  return Response.json({ slot }, { status: 200, headers: NO_STORE_HEADERS });
};

export const DELETE: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const rawSlot = extractSlotParam(event);
  if (!isSiteMediaSlotId(rawSlot)) {
    return Response.json(
      { error: "Invalid site media slot." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const slot = await resetSiteMediaSlot(auth.db, rawSlot);
  return Response.json({ slot }, { status: 200, headers: NO_STORE_HEADERS });
};
