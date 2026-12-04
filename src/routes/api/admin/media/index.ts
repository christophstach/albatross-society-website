import type { APIHandler } from "filesystem-routing/api";
import { requireAdmin } from "../../../../server/auth.ts";
import { extractR2Binding, extractRuntimeEnv } from "../../../../server/env.ts";
import { listMedia, uploadMedia } from "../../../../server/media.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export const GET: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const bucket = extractR2Binding(extractRuntimeEnv(event));
  const assets = await listMedia(bucket);

  return Response.json({ assets }, { status: 200, headers: NO_STORE_HEADERS });
};

export const POST: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  let formData: FormData;
  try {
    formData = await event.request.formData();
  } catch {
    return Response.json(
      { error: "Expected multipart/form-data payload." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const entry = formData.get("file");
  if (!entry || typeof entry === "string") {
    return Response.json(
      { error: 'Missing "file" field in form data.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const bucket = extractR2Binding(extractRuntimeEnv(event));
  const result = await uploadMedia(bucket, entry);
  if (!result.ok) {
    return Response.json(
      { error: result.error },
      { status: result.status, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json({ asset: result.asset }, { status: 201, headers: NO_STORE_HEADERS });
};
