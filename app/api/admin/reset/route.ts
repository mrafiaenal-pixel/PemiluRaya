export const dynamic = "force-dynamic";
import { ApiError, callAppsScript } from "@/lib/api";
import { routeError, routeOk } from "@/lib/route-response";
import { requireAdmin } from "@/lib/server-auth";

/** "Konfirmasi Urgent": reset status satu NIS + hapus baris suara terkait + log aksi admin. */
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = (await request.json()) as { nis?: string };
    const nis = String(body.nis ?? "").trim();
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(nis)) {
      throw new ApiError("VALIDASI", "NIS tidak valid.", false);
    }

    const data = await callAppsScript<{ nis: string; status: string }>(
      "resetStatusVote",
      { adminSid: admin.sid, nis, admin: admin.username },
      { retries: 1 },
    );
    return routeOk(data);
  } catch (error) {
    return routeError(error);
  }
}
