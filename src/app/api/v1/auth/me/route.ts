import { getSession } from "@/lib/auth";
import { apiOk, apiError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return apiError("UNAUTHORIZED", "Not signed in", 401);
  return apiOk({ user: session });
}
