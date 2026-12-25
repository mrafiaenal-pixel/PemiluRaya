export const dynamic = "force-dynamic";
import { ApiError, callAppsScript } from "@/lib/api";
import { routeError, routeOk } from "@/lib/route-response";
import { requireAdmin } from "@/lib/server-auth";

/** "Konfirmasi Urgent": reset status satu pemilih (Siswa/Guru) + hapus baris suara terkait + log aksi admin. */
export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = (await request.json()) as { nis?: string; peran?: "siswa" | "guru" };
    const nis = String(body.nis ?? "").trim();
    const peran = body.peran === "guru" ? "guru" : "siswa";

    if (peran === "siswa") {
      if (!/^[A-Za-z0-9._-]{3,30}$/.test(nis)) {
        throw new ApiError("VALIDASI", "NIS siswa tidak valid.", false);
      }
    } else if (nis.length < 3 || nis.length > 80) {
      throw new ApiError("VALIDASI", "Identitas guru tidak valid.", false);
    }

    const data = await callAppsScript<{ nis: string; status: string }>(
      "resetStatusVote",
      { adminSid: admin.sid, nis, peran, admin: admin.username },
      { retries: 1 },
    );
    return routeOk(data);
  } catch (error) {
    return routeError(error);
  }
}
