import { clearSessionCookie, getSession } from "@/lib/auth";
import { apiOk } from "@/lib/api";

export async function POST() {
  await clearSessionCookie();
  return apiOk({ loggedOut: true });
}

export async function GET() {
  const session = await getSession();
  return apiOk({ user: session });
}
