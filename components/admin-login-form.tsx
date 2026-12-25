"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, KeyRound, Loader2, Lock, ShieldAlert, User } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { SiteHeader } from "@/components/site-header";
import { ApiError, clientFetch } from "@/lib/api";

export function AdminLoginForm() {
  const router = useRouter();
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!user.trim() || !pass) {
      setError("Username dan kata sandi wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      await clientFetch("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ user: user.trim(), pass }),
      });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Username atau kata sandi admin salah.");
      setLoading(false);
    }
  }

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-5 py-8">
      <SiteHeader
        subtitle="Portal Khusus Panitia Pemilihan"
        right={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 shadow-sm transition hover:text-rose-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Bilik Pemilih
          </Link>
        }
      />

      <section className="panel relative mt-2 overflow-hidden border-slate-200/90 shadow-card animate-fade-up">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-600 via-red-500 to-rose-400"
        />

        <div className="mb-6 pt-1 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600 shadow-sm">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Masuk Portal Panitia</h1>
          <p className="mt-1 text-xs text-slate-500">
            Akses dashboard rekapitulasi suara, DPT Siswa &amp; Guru, serta log keamanan.
          </p>
        </div>

        {error && (
          <Alert variant="error" className="mb-5">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="user" className="label">
              Username Admin
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                id="user"
                autoComplete="username"
                autoFocus
                placeholder="Username admin panitia"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                disabled={loading}
                className="input pl-10 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pass" className="label">
              Kata Sandi
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                id="pass"
                type="password"
                autoComplete="current-password"
                placeholder="Kata sandi admin"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                disabled={loading}
                className="input pl-10 text-sm"
              />
            </div>
          </div>

          <button type="submit" className="btn mt-2" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />}
            <span>{loading ? "Memverifikasi Kredensial..." : "Masuk ke Dashboard"}</span>
            {!loading && <ArrowRight className="ml-auto h-4 w-4" />}
          </button>
        </form>
      </section>

      <p className="mt-6 text-center text-xs text-slate-400">
        Akses terbatas hanya untuk Panitia Pemilu OSIS SMK Bogor yang berwenang.
      </p>
    </main>
  );
}
