// Wrapper fetch ke Apps Script (server-side) + fetcher untuk SWR (client-side).
// Semua request melewati route handler Next.js supaya cookie httpOnly ikut terkirim
// dan Web App Apps Script tidak perlu mengurus CORS lintas origin.

import type { ApiResponse, AppsScriptAction, Calon } from "@/types";

// APPS_SCRIPT_URL (server-only) boleh dipakai untuk override saat testing/lokal.
// Di Vercel cukup NEXT_PUBLIC_APPS_SCRIPT_URL saja.
const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL || process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;

const RETRYABLE = new Set(["SIBUK", "TIMEOUT", "SERVER", "RATE_LIMIT"]);
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class ApiError extends Error {
  readonly code: string;
  readonly retryable: boolean;

  constructor(code: string, message: string, retryable = RETRYABLE.has(code)) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.retryable = retryable;
  }
}

export interface CallOptions {
  /** Jumlah percobaan. default 3. Untuk vote pakai 1 karena retry ada di client (3x / 2 detik). */
  retries?: number;
  /** Jeda dasar sebelum retry (ms), exponential backoff. */
  baseDelay?: number;
  timeoutMs?: number;
}

/** Panggil Apps Script. Selalu mengembalikan `data` atau melempar ApiError. */
export async function callAppsScript<T>(
  action: AppsScriptAction,
  payload: Record<string, unknown> = {},
  options: CallOptions = {},
): Promise<T> {
  if (!APPS_SCRIPT_URL) {
    throw new ApiError("SERVER", "NEXT_PUBLIC_APPS_SCRIPT_URL belum diisi.", false);
  }

  const { retries = 3, baseDelay = 500, timeoutMs = 8000 } = options;
  let lastError = new ApiError("SERVER", "Gagal menghubungi server pemilu.");

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      // text/plain menghindari preflight CORS bila suatu hari dipanggil langsung dari browser.
      const response = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action, ...payload }),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        throw new ApiError("SERVER", `Apps Script HTTP ${response.status}`);
      }

      const json = (await response.json()) as ApiResponse<T>;
      if (!json.ok || json.data === undefined) {
        const err = json.error ?? { code: "SERVER", message: "Respons tidak valid." };
        throw new ApiError(err.code, err.message);
      }
      return json.data;
    } catch (error) {
      lastError =
        error instanceof ApiError
          ? error
          : new ApiError(
              error instanceof Error && error.name === "TimeoutError" ? "TIMEOUT" : "SERVER",
              "Koneksi ke server pemilu terputus. Silakan coba lagi.",
            );

      if (!lastError.retryable || attempt === retries) break;
      await sleep(baseDelay * 2 ** (attempt - 1));
    }
  }

  throw lastError;
}

/** Fetcher SWR untuk route handler Next.js milik sendiri. */
export async function clientFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const json = (await response.json()) as ApiResponse<T>;
  if (!json.ok || json.data === undefined) {
    const err = json.error ?? { code: "SERVER", message: "Respons tidak valid." };
    throw new ApiError(err.code, err.message);
  }
  return json.data;
}

/** Konfigurasi SWR standar: retry otomatis, jeda 2 detik, tidak refetch berulang. */
export const SWR_CONFIG = {
  errorRetryCount: 3,
  errorRetryInterval: 2000,
  dedupingInterval: 5 * 60 * 1000,
  revalidateOnFocus: false,
  revalidateIfStale: false,
} as const;

// Cache proses Next untuk daftar calon (Apps Script juga sudah pakai CacheService).
let calonCache: { value: Calon[]; at: number } | null = null;

export async function getCalonCached(): Promise<Calon[]> {
  if (calonCache && Date.now() - calonCache.at < 60_000) return calonCache.value;
  const value = await callAppsScript<Calon[]>("getCalon");
  calonCache = { value, at: Date.now() };
  return value;
}
