import type { APIHandler } from "filesystem-routing/api";
import { createDb } from "../../db/client.ts";
import { extractD1Binding, extractRuntimeEnv } from "../../server/env.ts";
import { createInquiry, validateCreateInquiryInput } from "../../server/inquiries.ts";

export const POST: APIHandler = async (event) => {
  let body: unknown;
  try {
    body = await event.request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const validation = validateCreateInquiryInput(body);
  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: 400 });
  }

  const d1 = extractD1Binding(extractRuntimeEnv(event));
  if (!d1) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  const db = createDb(d1);
  const record = await createInquiry(db, validation.data);

  return Response.json({ ok: true, id: record.id }, { status: 201 });
};
