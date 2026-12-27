import type { APIHandler } from "../types.ts";
import { createDb } from "../../../db/client.ts";
import { extractD1Binding } from "../../env.ts";
import { createInquiry, validateCreateInquiryInput } from "../../inquiries.ts";
import { deliverNotification } from "../../notifications.ts";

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

  const { env, waitUntil } = event;
  const d1 = extractD1Binding(env);
  if (!d1) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  const db = createDb(d1);
  const record = await createInquiry(db, validation.data);

  const delivery = deliverNotification(db, env, record.id);
  if (waitUntil) waitUntil(delivery);
  else await delivery;

  return Response.json({ ok: true, id: record.id }, { status: 201 });
};
