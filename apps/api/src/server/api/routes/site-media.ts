import type { APIHandler } from "../types.ts";
import { createDb } from "../../../db/client.ts";
import { extractD1Binding } from "../../env.ts";
import { getSiteMediaMap } from "../../siteMedia.ts";

export const GET: APIHandler = async (event) => {
  const d1 = extractD1Binding(event.env);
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
