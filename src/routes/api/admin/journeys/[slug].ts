import type { APIEvent, APIHandler } from "filesystem-routing/api";
import { requireAdmin } from "../../../../server/auth.ts";
import {
  deleteJourney,
  getJourneyRecordBySlug,
  updateJourney,
  validateJourneyInput,
} from "../../../../server/journeys.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function extractSlug(event: APIEvent): string {
  return event.params?.slug?.trim() ?? "";
}

export const GET: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const slug = extractSlug(event);
  if (!slug) {
    return Response.json(
      { error: "Journey slug is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const journey = await getJourneyRecordBySlug(auth.db, slug);
  if (!journey) {
    return Response.json(
      { error: "Journey not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json({ journey }, { status: 200, headers: NO_STORE_HEADERS });
};

export const PUT: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const slug = extractSlug(event);
  if (!slug) {
    return Response.json(
      { error: "Journey slug is required." },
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

  const validation = validateJourneyInput(body);
  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  if (validation.data.slug !== slug) {
    const conflicting = await getJourneyRecordBySlug(auth.db, validation.data.slug);
    if (conflicting) {
      return Response.json(
        { error: `A journey with slug "${validation.data.slug}" already exists.` },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }
  }

  const journey = await updateJourney(auth.db, slug, validation.data);
  if (!journey) {
    return Response.json(
      { error: "Journey not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json({ journey }, { status: 200, headers: NO_STORE_HEADERS });
};

export const DELETE: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const slug = extractSlug(event);
  if (!slug) {
    return Response.json(
      { error: "Journey slug is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await deleteJourney(auth.db, slug);
  if (!deleted) {
    return Response.json(
      { error: "Journey not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
};
