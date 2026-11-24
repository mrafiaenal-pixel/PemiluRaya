export const dynamic = "force-dynamic";
import { COOKIE } from "@/lib/auth";
import { routeOk } from "@/lib/route-response";

export async function POST() {
  const response = routeOk({ loggedOut: true });
  response.cookies.set(COOKIE.admin, "", { path: "/", maxAge: 0 });
  return response;
}
