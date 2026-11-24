// Cookie httpOnly ditandatangani HMAC-SHA256 agar tidak bisa dimodifikasi browser.
// Memakai Web Crypto supaya kode ini bisa dipakai di middleware (Edge) dan route handler (Node).

import type { AdminSession, VoteReceipt, VoterSession } from "@/types";

export const COOKIE = {
  voter: "pemilu_voter",
  admin: "pemilu_admin",
  receipt: "pemilu_receipt",
} as const;

const SECRET =
  process.env.SESSION_SECRET ??
  "dev-only-secret-ganti-di-vercel-panjang-minimal-32-karakter";

if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
  // eslint-disable-next-line no-console
  console.error("[auth] SESSION_SECRET belum diisi di environment production!");
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): string {
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Payload JSON + tanda tangan: "<base64url>.<hex>" */
export async function signSession<T extends object>(payload: T): Promise<string> {
  const body = toBase64Url(JSON.stringify(payload));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), new TextEncoder().encode(body));
  return `${body}.${toHex(sig)}`;
}

/** Verifikasi tanda tangan + kedaluwarsa. Null = cookie invalid. */
export async function verifySession<T extends { exp: number }>(
  raw: string | undefined | null,
): Promise<T | null> {
  if (!raw) return null;
  const [body, sig, extra] = raw.split(".");
  if (!body || !sig || extra) return null;

  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(),
      Uint8Array.from(sig.match(/.{2}/g)?.map((h) => parseInt(h, 16)) ?? [], (b) => b),
      new TextEncoder().encode(body),
    );
    if (!valid) return null;

    const payload = JSON.parse(fromBase64Url(body)) as T;
    if (typeof payload.exp !== "number" || payload.exp <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export const readVoter = (raw: string | undefined | null) => verifySession<VoterSession>(raw);
export const readAdmin = (raw: string | undefined | null) => verifySession<AdminSession>(raw);
export const readReceipt = (raw: string | undefined | null) => verifySession<VoteReceipt>(raw);

/** Opsi cookie aman. maxAge dalam detik. */
export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export const VOTER_MAX_AGE = 15 * 60; // 15 menit, sama dengan TTL sesi Apps Script
export const ADMIN_MAX_AGE = 60 * 60; // 1 jam
export const RECEIPT_MAX_AGE = 60 * 60;
