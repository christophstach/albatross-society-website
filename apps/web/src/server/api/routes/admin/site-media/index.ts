import type { APIHandler } from "../../../types.ts";
import { requireAdmin } from "../../../../auth.ts";
import { listSiteMedia } from "../../../../siteMedia.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export const GET: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const slots = await listSiteMedia(auth.db);
  return Response.json({ slots }, { status: 200, headers: NO_STORE_HEADERS });
};
