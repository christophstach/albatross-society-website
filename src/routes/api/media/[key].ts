import type { APIHandler } from "filesystem-routing/api";
import { extractR2Binding, extractRuntimeEnv } from "../../../server/env.ts";
import { getMediaObject, isValidMediaKey } from "../../../server/media.ts";

export const GET: APIHandler = async (event) => {
  const key = event.params?.key?.trim() ?? "";
  if (!key || !isValidMediaKey(key)) {
    return Response.json(
      { error: "Invalid media key." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const bucket = extractR2Binding(extractRuntimeEnv(event));
  const object = await getMediaObject(bucket, key);
  if (!object) {
    return Response.json(
      { error: "Media object not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const headers = new Headers({
    "Content-Type": object.contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    ETag: object.etag,
  });

  const ifNoneMatch = event.request.headers.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch === object.etag) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(object.body, {
    status: 200,
    headers,
  });
};
