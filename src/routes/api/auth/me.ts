import type { APIHandler } from "filesystem-routing/api";
import { requireAdmin } from "../../../server/auth.ts";

export const GET: APIHandler = async (event) => {
  const auth = await requireAdmin(event);
  if (!auth.ok) {
    return auth.response;
  }

  return Response.json(
    { user: auth.user },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
};
