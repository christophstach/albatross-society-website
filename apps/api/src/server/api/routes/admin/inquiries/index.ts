import { InquiryStatusFilterSchema } from "@albatross/contracts/schemas";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { APIHandler } from "../../../types.ts";
import { requireAdmin } from "../../../../auth.ts";
import { listInquiries } from "../../../../inquiries.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const decodeStatusFilter = Schema.decodeUnknownResult(InquiryStatusFilterSchema);

export const GET: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const status = decodeStatusFilter(new URL(event.request.url).searchParams.get("status") ?? "");
  if (Result.isFailure(status)) {
    return Response.json(
      { error: 'Invalid status filter. Must be "new", "contacted", or "archived".' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const inquiries = await listInquiries(auth.db, status.success || undefined);
  return Response.json({ inquiries }, { status: 200, headers: NO_STORE_HEADERS });
};
