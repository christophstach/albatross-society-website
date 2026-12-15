import { notifyInquiry } from "../../server/inquiry-email.ts";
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

  const env = extractRuntimeEnv(event);
  const d1 = extractD1Binding(env);
  if (!d1) {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }

  const db = createDb(d1);
  const record = await createInquiry(db, validation.data);

  const delivery = notifyInquiry(env, record);
  const request = event.request as Request & { waitUntil?: (task: Promise<void>) => void };
  const ctx = (
    event.context as { cloudflare?: { context?: Pick<typeof request, "waitUntil"> } } | undefined
  )?.cloudflare?.context;
  if (request.waitUntil) request.waitUntil(delivery);
  else if (ctx?.waitUntil) ctx.waitUntil(delivery);
  else await delivery;

  return Response.json({ ok: true, id: record.id }, { status: 201 });
};
