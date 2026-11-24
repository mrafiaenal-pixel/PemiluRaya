"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  ChevronDown,
  GraduationCap,
  Headphones,
  IdCard,
  Info,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { SiteHeader } from "@/components/site-header";
import { StepIndicator } from "@/components/step-indicator";
import { ApiError, clientFetch } from "@/lib/api";
import type { ApiErrorCode, KategoriPemilih } from "@/types";

const PESAN: Partial<Record<ApiErrorCode, string>> = {
  NIS_TIDAK_ADA:
    "Data tidak ditemukan dalam DPT Pemilu Raya OSIS. Pastikan NIS Siswa sudah terdaftar di Spreadsheet.",
  SUDAH_VOTE: "Hak suara ini sudah digunakan sebelumnya. Satu pemilih hanya dapat memilih satu kali.",
  SESI_AKTIF: "Sesi pemilihan masih aktif di tab atau perangkat lain.",
  SESI_NYANGKUT: "Sesi sebelumnya terputus dan sudah direset otomatis. Silakan klik tombol Masuk sekali lagi.",
  SIBUK: "Server sedang ramai. Silakan tunggu 2 detik lalu coba lagi.",
  VALIDASI: "Input tidak valid. Untuk siswa masukkan NIS alfanumerik 3–30 karakter. Untuk guru masukkan nama lengkap minimal 3 huruf.",
  TIMEOUT: "Koneksi ke spreadsheet/server terputus. Periksa jaringan Anda.",
  SERVER: "Server pemilu sedang disiapkan atau URL Apps Script belum aktif.",
};

const kontak = process.env.NEXT_PUBLIC_ADMIN_CONTACT || "https://wa.me/6281234567890";

const TAHAPAN = [
  { no: 1, title: "1. Masukkan Identitas", desc: "Pilih tab Siswa (isi NIS) atau tab Guru (isi Nama Lengkap), lalu klik Masuk Bilik Suara." },
  { no: 2, title: "2. Tentukan Pilihan", desc: "Perhatikan foto poster, nama, dan visi-misi calon ketua & wakil ketua OSIS." },
  { no: 3, title: "3. Konfirmasi Suara", desc: "Klik tombol merah-putih 'PILIH CALON' lalu konfirmasi. Suara sah langsung tersimpan." },
];

export function LoginForm({ alasan }: { alasan?: string }) {
  const router = useRouter();
  const [peran, setPeran] = useState<KategoriPemilih>("siswa");
  const [nis, setNis] = useState("");
  const [namaGuru, setNamaGuru] = useState("");
  const [error, setError] = useState<string | null>(
    alasan === "sesi" ? "Sesi pemilih telah berakhir. Silakan masuk kembali." : null,
  );
  const [loading, setLoading] = useState(false);
  const [showPanduan, setShowPanduan] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const inputUtama = peran === "siswa" ? nis.trim() : namaGuru.trim();
    if (!inputUtama) {
      setError(peran === "siswa" ? "Nomor Induk Siswa (NIS) wajib diisi." : "Nama lengkap Guru wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      await clientFetch("/api/session/login", {
        method: "POST",
        body: JSON.stringify({
          nis: inputUtama,
          peran,
          nama: peran === "guru" ? inputUtama : undefined,
        }),
      });
      router.replace("/vote");
      router.refresh();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "SERVER";
      setError(PESAN[code as ApiErrorCode] ?? "Gagal masuk. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 py-7 sm:px-8">
      <SiteHeader
        subtitle="Bilik Suara Pemilihan Ketua & Wakil Ketua OSIS"
        right={
          <button
            type="button"
            onClick={() => setShowPanduan(!showPanduan)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 shadow-sm transition hover:bg-rose-50"
          >
            <BookOpen className="h-4 w-4" />
            <span>Panduan Memilih</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showPanduan ? "rotate-180" : ""}`} />
          </button>
        }
      />

      {/* Accordion / Banner Panduan Langkah */}
      {showPanduan && (
        <section className="mb-8 rounded-2xl border border-rose-200 bg-white p-6 shadow-sm animate-fade-up">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white text-xs font-bold">
                i
              </span>
              Panduan Langkah Pemilihan Suara (User-Friendly &amp; Cepat)
            </h2>
            <button
              onClick={() => setShowPanduan(false)}
              className="text-xs font-semibold text-slate-400 hover:text-rose-600"
            >
              Tutup [✕]
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {TAHAPAN.map((t) => (
              <div key={t.no} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <p className="text-xs font-extrabold text-rose-600">{t.title}</p>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{t.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid flex-1 items-center gap-8 pb-10 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Kolom Kiri: Informasi Singkat & Ramah Pengguna */}
        <section className="animate-fade-up">
          <span className="eyebrow">
            <span className="h-2 w-2 rounded-full bg-rose-600" />
            Pemilu OSIS SMK Bogor · 2026/2027
          </span>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            Selamat Datang di <br />
            <span className="text-rose-600">Bilik Suara Pemilu Raya</span>
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 max-w-md">
            Gunakan hak pilih Anda secara jujur dan rahasia. Siswa dapat masuk menggunakan <strong>NIS</strong>, sedangkan Bapak/Ibu Guru dapat masuk menggunakan <strong>Nama Lengkap</strong>. Seluruh suara otomatis tersimpan rapi di spreadsheet panitia.
          </p>

          <div className="mt-6 space-y-3 max-w-md">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <CheckCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Verifikasi DPT Otomatis</p>
                <p className="text-[11px] text-slate-500">Tercatat di sheet Siswa &amp; Guru tanpa risiko suara ganda.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Aman &amp; Terenkripsi</p>
                <p className="text-[11px] text-slate-500">Dilindungi sesi cookie httpOnly &amp; tanda tangan HMAC-SHA256.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Kolom Kanan: Card Login Putih Bersih */}
        <section className="panel border-slate-200 shadow-card animate-fade-up">
          <StepIndicator aktif={1} />

          <div className="mt-6 text-center">
            <h2 className="text-lg font-extrabold text-slate-900">Masuk untuk Memilih</h2>
            <p className="mt-1 text-xs text-slate-500">Silakan pilih peran Anda di bawah ini:</p>
          </div>

          {/* Toggle Peran Siswa / Guru yang Jelas & Ramah */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => {
                setPeran("siswa");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition ${
                peran === "siswa"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Siswa / Murid
            </button>
            <button
              type="button"
              onClick={() => {
                setPeran("guru");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition ${
                peran === "guru"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserCheck className="h-4 w-4" />
              Guru / Tendik
            </button>
          </div>

          {error && (
            <Alert variant="error" className="mt-5">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {peran === "siswa" ? (
              <div>
                <label htmlFor="nis" className="label">
                  Nomor Induk Siswa (NIS)
                </label>
                <div className="relative">
                  <IdCard className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    id="nis"
                    name="nis"
                    inputMode="text"
                    autoComplete="username"
                    autoFocus
                    placeholder="Contoh: 2026001"
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    disabled={loading}
                    className="input pl-11"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1">
                  <Info className="h-3 w-3 text-rose-500" />
                  NIS Anda terdaftar di daftar DPT sekolah.
                </p>
              </div>
            ) : (
              <div>
                <label htmlFor="namaGuru" className="label">
                  Nama Lengkap Guru / Pendidik
                </label>
                <div className="relative">
                  <UserCheck className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    id="namaGuru"
                    name="namaGuru"
                    type="text"
                    autoFocus
                    placeholder="Contoh: Dra. Hj. Siti Rahmawati, M.Pd"
                    value={namaGuru}
                    onChange={(e) => setNamaGuru(e.target.value)}
                    disabled={loading}
                    className="input pl-11"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1">
                  <LockKeyhole className="h-3 w-3 text-rose-500" />
                  Guru dapat login dengan nama dan direkap rapi oleh panitia.
                </p>
              </div>
            )}

            <button type="submit" className="btn mt-2" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              <span>{loading ? "Memverifikasi data..." : "Masuk Bilik Suara"}</span>
              {!loading && <ArrowRight className="ml-auto h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <a
              href={kontak}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>Butuh bantuan panitia? Hubungi WhatsApp</span>
            </a>
          </div>
        </section>
      </div>

      <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-200/60">
        Pemilu Raya OSIS SMK Bogor · Sistem E-Voting Resmi Terhubung ke Google Spreadsheet
      </footer>
    </main>
  );
}
