import type { APIHandler } from "filesystem-routing/api";
import { createDb } from "../../db/client.ts";
import { extractD1Binding, extractRuntimeEnv } from "../../server/env.ts";
import { getSiteMediaMap } from "../../server/siteMedia.ts";

export const GET: APIHandler = async (event) => {
  const d1 = extractD1Binding(extractRuntimeEnv(event));
  const db = d1 ? createDb(d1) : undefined;
  const slots = await getSiteMediaMap(db);

  return Response.json(
    { slots },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=60",
      },
    },
  );
};
