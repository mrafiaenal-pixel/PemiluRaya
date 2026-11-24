// Guard halaman: /vote hanya untuk sesi voter aktif, /admin hanya untuk admin.
// Setelah vote berhasil cookie voter dihapus => tombol Back tidak bisa masuk bilik suara lagi.

import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, readAdmin, readReceipt, readVoter } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const voter = await readVoter(request.cookies.get(COOKIE.voter)?.value);
  const admin = await readAdmin(request.cookies.get(COOKIE.admin)?.value);
  const receipt = await readReceipt(request.cookies.get(COOKIE.receipt)?.value);

  const redirect = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const res = NextResponse.redirect(url);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };

  if (pathname === "/" && (receipt || voter)) {
    return redirect(receipt ? "/thanks" : "/vote");
  }

  if (pathname.startsWith("/vote") && !voter) {
    return redirect("/?alasan=sesi");
  }

  if (pathname === "/thanks" && !receipt && !voter) {
    return redirect("/");
  }

  if (pathname === "/admin/login" && admin) {
    return redirect("/admin");
  }

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !admin) {
    return redirect("/admin/login");
  }

  const response = NextResponse.next();
  // Halaman bilik suara & admin tidak boleh di-cache browser/proxy.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/", "/vote/:path*", "/thanks", "/admin/:path*"],
};
