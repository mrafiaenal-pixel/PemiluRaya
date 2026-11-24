export const dynamic = "force-dynamic";
import { COOKIE } from "@/lib/auth";
import { routeOk } from "@/lib/route-response";

/** Dipakai jika pemilih ingin keluar sebelum memilih. Token di Apps Script kedaluwarsa sendiri. */
export async function POST() {
  const response = routeOk({ loggedOut: true });
  response.cookies.set(COOKIE.voter, "", { path: "/", maxAge: 0 });
  response.cookies.set(COOKIE.receipt, "", { path: "/", maxAge: 0 });
  return response;
}
