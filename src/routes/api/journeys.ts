import type { APIEvent, APIHandler } from "filesystem-routing/api";
import { createDb } from "../../db/client.ts";
import { extractD1Binding, type RuntimeEnvInput } from "../../server/env.ts";
import { listPublicJourneys } from "../../server/journeys.ts";

function isRecord(value: unknown): value is RuntimeEnvInput {
  return typeof value === "object" && value !== null;
}

function extractRuntimeEnv(event: APIEvent): RuntimeEnvInput | undefined {
  if (isRecord(event.env)) {
    return event.env;
  }

  const context = event.context;
  if (isRecord(context) && isRecord(context.cloudflare) && isRecord(context.cloudflare.env)) {
    return context.cloudflare.env;
  }

  return undefined;
}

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
