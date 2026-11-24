export const dynamic = "force-dynamic";
import { COOKIE, cookieOptions, signSession, VOTER_MAX_AGE } from "@/lib/auth";
import { callAppsScript } from "@/lib/api";
import { routeError, routeOk } from "@/lib/route-response";
import type { LoginPemilihResult } from "@/types";

/** Login pemilih (Siswa atau Guru): Apps Script memverifikasi DPT, Next.js menyimpan cookie HMAC terenkripsi */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { nis?: string; peran?: "siswa" | "guru"; nama?: string };
    const rawInput = String(body.nis ?? "").trim();
    const peran = body.peran === "guru" ? "guru" : "siswa";

    if (peran === "siswa") {
      // Validasi NIS / NIM: alfanumerik 3-30 karakter
      if (!/^[A-Za-z0-9._-]{3,30}$/.test(rawInput)) {
        throw new Error("NIS tidak valid. Gunakan 3–30 karakter alfanumerik.");
      }
    } else {
      // Validasi Guru: minimal 3 karakter nama/nip
      if (rawInput.length < 3 || rawInput.length > 80) {
        throw new Error("Nama Guru / Tendik wajib diisi (minimal 3 karakter).");
      }
    }

    // Panggil Apps Script dengan parameter peran dan nama
    const data = await callAppsScript<LoginPemilihResult>("loginPemilih", {
      nis: rawInput,
      peran,
      nama: body.nama ? String(body.nama).trim() : rawInput,
    });

    const signed = await signSession({
      nis: data.nis,
      nama: data.nama,
      peran: data.peran || peran,
      token: data.token,
      exp: data.expiresAt,
    });

    const response = routeOk({
      nis: data.nis,
      nama: data.nama,
      kelas: data.kelas,
      peran: data.peran || peran,
    });
    response.cookies.set(COOKIE.voter, signed, cookieOptions(VOTER_MAX_AGE));
    return response;
  } catch (error) {
    return routeError(error);
  }
}
