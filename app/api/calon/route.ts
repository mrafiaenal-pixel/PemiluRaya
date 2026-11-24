export const dynamic = "force-dynamic";
import { getCalonCached } from "@/lib/api";
import { routeError, routeOk } from "@/lib/route-response";

/** Daftar calon bersifat publik; cache SWR 5 menit + cache Apps Script + cache proses Next. */
export async function GET() {
  try {
    const data = await getCalonCached();
    return routeOk(data, { headers: { "Cache-Control": "private, max-age=60" } });
  } catch (error) {
    return routeError(error);
  }
}
