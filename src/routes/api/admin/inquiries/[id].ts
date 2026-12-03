import type { APIEvent, APIHandler } from "filesystem-routing/api";
import { requireAdmin } from "../../../../server/auth.ts";
import {
  deleteInquiry,
  updateInquiry,
  validateUpdateInquiryInput,
} from "../../../../server/inquiries.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function extractId(event: APIEvent): string {
  return event.params?.id?.trim() ?? "";
}

export const PATCH: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const id = extractId(event);
  if (!id) {
    return Response.json(
      { error: "Inquiry id is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await event.request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const validation = validateUpdateInquiryInput(body);
  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const inquiry = await updateInquiry(auth.db, id, validation.data);
  if (!inquiry) {
    return Response.json(
      { error: "Inquiry not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json({ inquiry }, { status: 200, headers: NO_STORE_HEADERS });
};

export const DELETE: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const id = extractId(event);
  if (!id) {
    return Response.json(
      { error: "Inquiry id is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await deleteInquiry(auth.db, id);
  if (!deleted) {
    return Response.json(
      { error: "Inquiry not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
};
