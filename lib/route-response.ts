// Helper balasan route handler. Dipisah dari lib/api.ts supaya modul client
// (yang memakai ApiError/clientFetch) tidak mengimpor next/server.

import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import type { ApiErrorBody, ApiResponse } from "@/types";

export function routeOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data } satisfies ApiResponse<T>, init);
}

export function routeError(error: unknown, status = 400): NextResponse {
  if (!(error instanceof ApiError)) console.error("[api] error tak terduga:", error);
  const body: ApiErrorBody =
    error instanceof ApiError
      ? { code: error.code, message: error.message }
      : { code: "SERVER", message: "Terjadi kesalahan pada server." };
  const httpStatus = body.code === "SIBUK" ? 503 : body.code === "SERVER" ? 500 : status;
  return NextResponse.json({ ok: false, error: body } satisfies ApiResponse<never>, {
    status: httpStatus,
  });
}
