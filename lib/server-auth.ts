// Helper sisi server untuk membaca cookie httpOnly dari route handler / server component.

import { cookies } from "next/headers";
import { COOKIE, readAdmin, readReceipt, readVoter } from "@/lib/auth";
import { ApiError } from "@/lib/api";

export async function currentVoter() {
  return readVoter(cookies().get(COOKIE.voter)?.value);
}

export async function currentAdmin() {
  return readAdmin(cookies().get(COOKIE.admin)?.value);
}

export async function currentReceipt() {
  return readReceipt(cookies().get(COOKIE.receipt)?.value);
}

export async function requireVoter() {
  const voter = await currentVoter();
  if (!voter) throw new ApiError("TOKEN_INVALID", "Sesi pemilih tidak ditemukan. Silakan masuk lagi.", false);
  return voter;
}

export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) throw new ApiError("ADMIN_INVALID", "Sesi admin habis. Silakan masuk lagi.", false);
  return admin;
}
