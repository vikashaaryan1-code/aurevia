import { NextRequest } from "next/server";
import { getApiAuth } from "@/lib/auth";
import { apiError, apiOk } from "@/lib/api";
import { ROLE_DEFAULT_HOME } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const auth = await getApiAuth(req);
  if (!auth) {
    return apiError("UNAUTHORIZED", "Not authenticated", 401);
  }
  return apiOk({
    ...auth,
    redirectTo: ROLE_DEFAULT_HOME[auth.role] ?? "/",
  });
}
