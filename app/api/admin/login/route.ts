export const dynamic = "force-dynamic";
import { COOKIE, cookieOptions, ADMIN_MAX_AGE, signSession } from "@/lib/auth";
import { ApiError, callAppsScript } from "@/lib/api";
import { routeError, routeOk } from "@/lib/route-response";
import type { AdminLoginResult } from "@/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { user?: string; pass?: string };
    const user = String(body.user ?? "").trim();
    const pass = String(body.pass ?? "");
    if (!user || !pass) {
      throw new ApiError("VALIDASI", "Username dan kata sandi wajib diisi.", false);
    }

    const data = await callAppsScript<AdminLoginResult>("loginAdmin", { user, pass }, { retries: 1 });
    const signed = await signSession({
      sid: data.sid,
      username: data.username,
      exp: data.expiresAt,
    });

    const response = routeOk({ username: data.username });
    response.cookies.set(COOKIE.admin, signed, cookieOptions(ADMIN_MAX_AGE));
    return response;
  } catch (error) {
    return routeError(error);
  }
}
