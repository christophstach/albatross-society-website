import type { APIHandler } from "filesystem-routing/api";
import { requireAdmin } from "../../../../server/auth.ts";
import {
  createJourney,
  getJourneyRecordBySlug,
  listAllJourneys,
  validateJourneyInput,
} from "../../../../server/journeys.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export const GET: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const journeys = await listAllJourneys(auth.db);
  return Response.json({ journeys }, { status: 200, headers: NO_STORE_HEADERS });
};

export const POST: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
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

  const existing = await getJourneyRecordBySlug(auth.db, validation.data.slug);
  if (existing) {
    return Response.json(
      { error: `A journey with slug "${validation.data.slug}" already exists.` },
      { status: 409, headers: NO_STORE_HEADERS },
    );
  }

  const journey = await createJourney(auth.db, validation.data);
  return Response.json({ journey }, { status: 201, headers: NO_STORE_HEADERS });
};
