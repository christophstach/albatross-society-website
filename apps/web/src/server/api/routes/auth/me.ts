import type { APIHandler } from "../../types.ts";
import { requireAdmin } from "../../../auth.ts";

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
