import type { APIHandler } from "filesystem-routing/api";
import { requireAdmin } from "../../../../server/auth.ts";
import { listInquiries, type InquiryStatus } from "../../../../server/inquiries.ts";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const VALID_STATUSES: ReadonlySet<string> = new Set<InquiryStatus>([
  "new",
  "contacted",
  "archived",
]);

export const GET: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  const url = new URL(event.request.url);
  const rawStatus = url.searchParams.get("status")?.trim();

  let status: InquiryStatus | undefined;
  if (rawStatus) {
    if (!VALID_STATUSES.has(rawStatus)) {
      return Response.json(
        { error: 'Invalid status filter. Must be "new", "contacted", or "archived".' },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    status = rawStatus as InquiryStatus;
  }

  const inquiries = await listInquiries(auth.db, status);
  return Response.json({ inquiries }, { status: 200, headers: NO_STORE_HEADERS });
};
