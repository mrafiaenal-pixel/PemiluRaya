export const dynamic = "force-dynamic";
import { callAppsScript } from "@/lib/api";
import { routeError, routeOk } from "@/lib/route-response";
import { requireAdmin } from "@/lib/server-auth";
import type { Rekap } from "@/types";

/** Chart admin dibaca dari counter CacheService Apps Script, bukan dihitung dari sheet. */
export async function GET() {
  try {
    const admin = await requireAdmin();
    const data = await callAppsScript<Rekap>("getRekap", { adminSid: admin.sid });
    return routeOk(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return routeError(error);
  }
}
