import type { APIHandler } from "../types.ts";
import { createDb } from "../../../db/client.ts";
import { extractD1Binding, extractRuntimeEnv } from "../../env.ts";
import { listPublicJourneys } from "../../journeys.ts";

export const GET: APIHandler = async (event) => {
  const d1 = extractD1Binding(extractRuntimeEnv(event));
  const db = d1 ? createDb(d1) : undefined;
  const journeys = await listPublicJourneys(db);

  return Response.json(
    { journeys },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60",
      },
    },
  );
};
