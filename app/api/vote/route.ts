export const dynamic = "force-dynamic";
import { COOKIE, cookieOptions, signSession, RECEIPT_MAX_AGE } from "@/lib/auth";
import { ApiError, callAppsScript } from "@/lib/api";
import { routeError, routeOk } from "@/lib/route-response";
import { requireVoter } from "@/lib/server-auth";
import type { SubmitVoteResult } from "@/types";

/** Submit suara. Retry 3x terjadi di client (jeda 2 detik) bila Apps Script balas SIBUK. */
export async function POST(request: Request) {
  try {
    const voter = await requireVoter();
    const body = (await request.json()) as { calonId?: string };
    const calonId = String(body.calonId ?? "").trim();
    if (!calonId) throw new ApiError("VALIDASI", "Pilih salah satu calon terlebih dahulu.", false);

    // retries: 1 -> client yang mengatur retry supaya pengguna lihat progres.
    const data = await callAppsScript<SubmitVoteResult>(
      "submitVote",
      { nis: voter.nis, token: voter.token, calonId, peran: voter.peran || "siswa" },
      { retries: 1, timeoutMs: 6000 },
    );

    const receipt = await signSession({
      nis: voter.nis,
      nama: voter.nama,
      peran: voter.peran || "siswa",
      noUrut: data.noUrut,
      namaPasangan: data.nama,
      exp: Date.now() + RECEIPT_MAX_AGE * 1000,
    });

    const response = routeOk({ ok: true });
    // Kunci bilik suara: cookie voter dihapus sehingga tombol Back tidak bisa masuk /vote.
    response.cookies.set(COOKIE.voter, "", { path: "/", maxAge: 0 });
    response.cookies.set(COOKIE.receipt, receipt, cookieOptions(RECEIPT_MAX_AGE));
    return response;
  } catch (error) {
    return routeError(error);
  }
}
