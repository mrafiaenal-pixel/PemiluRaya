export const dynamic = "force-dynamic";
import { COOKIE } from "@/lib/auth";
import { callAppsScript } from "@/lib/api";
import { routeOk } from "@/lib/route-response";
import { currentVoter } from "@/lib/server-auth";
import type { ApiErrorBody } from "@/types";

/** Dipanggil /vote sebelum form aktif: cek token masih hidup di CacheService Apps Script. */
export async function GET() {
  const voter = await currentVoter();
  if (!voter) {
    const response = routeOk({ valid: false, error: { code: "TOKEN_INVALID", message: "Sesi habis." } });
    response.cookies.set(COOKIE.voter, "", { path: "/", maxAge: 0 });
    return response;
  }

  try {
    await callAppsScript("cekSesi", { nis: voter.nis, token: voter.token }, { retries: 1 });
    return routeOk({ valid: true, nama: voter.nama });
  } catch (error) {
    const err: ApiErrorBody =
      error instanceof Error
        ? { code: "TOKEN_INVALID", message: error.message }
        : { code: "TOKEN_INVALID", message: "Sesi tidak valid." };
    const response = routeOk({ valid: false, error: err });
    response.cookies.set(COOKIE.voter, "", { path: "/", maxAge: 0 });
    return response;
  }
}
