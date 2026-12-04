import type { APIHandler } from "filesystem-routing/api";
import { requireAdmin } from "../../../../server/auth.ts";
import { extractR2Binding, extractRuntimeEnv } from "../../../../server/env.ts";
import { deleteMedia, isValidMediaKey } from "../../../../server/media.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export const DELETE: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const key = event.params?.key?.trim() ?? "";
  if (!key || !isValidMediaKey(key)) {
    return Response.json(
      { error: "Invalid media key." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const bucket = extractR2Binding(extractRuntimeEnv(event));
  const deleted = await deleteMedia(bucket, key);
  if (!deleted) {
    return Response.json(
      { error: "Media object not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json({ deleted: true, key }, { status: 200, headers: NO_STORE_HEADERS });
};
