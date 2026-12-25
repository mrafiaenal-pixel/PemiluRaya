"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  FileSpreadsheet,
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
    "Data NIS tidak ditemukan dalam DPT Pemilu Raya OSIS. Hubungi panitia jika NIS Anda belum masuk Spreadsheet.",
  SUDAH_VOTE: "Hak suara ini sudah digunakan sebelumnya. Satu pemilih hanya berhak satu suara.",
  SESI_AKTIF: "Sesi pemilihan masih aktif di tab atau perangkat lain. Tutup sesi tersebut atau hubungi panitia.",
  SESI_NYANGKUT: "Sesi sebelumnya terputus dan sudah kami amankan. Silakan klik tombol Masuk sekali lagi.",
  SIBUK: "Sistem sedang melayani pemilih lain. Tunggu 2 detik lalu coba lagi.",
  VALIDASI:
    "Format input belum sesuai. Siswa wajib mengisi NIS 3–30 karakter tanpa spasi; Guru mengisi Nama Lengkap minimal 3 huruf.",
  TIMEOUT: "Koneksi ke server spreadsheet terputus. Periksa jaringan lalu coba lagi.",
  SERVER: "Server pemilu belum siap atau URL Apps Script belum terhubung. Hubungi admin panitia.",
};

const kontak = process.env.NEXT_PUBLIC_ADMIN_CONTACT || "https://wa.me/6281234567890";

const KEUNGGULAN = [
  {
    Icon: ShieldCheck,
    title: "Enkripsi HMAC-SHA256",
    desc: "Sesi dikunci dalam cookie httpOnly anti-manipulasi.",
  },
  {
    Icon: FileSpreadsheet,
    title: "Sinkronisasi Spreadsheet",
    desc: "Data DPT Siswa, Guru & suara tercatat real-time.",
  },
  {
    Icon: BarChart3,
    title: "Rekapitulasi Panitia",
    desc: "Partisipasi siswa dan guru dipantau otomatis.",
  },
];

const TAHAPAN = [
  {
    no: "01",
    title: "Verifikasi Identitas",
    desc: "Pilih tab Siswa (isi NIS) atau tab Guru (isi Nama Lengkap), lalu masuk ke bilik suara.",
  },
  {
    no: "02",
    title: "Pelajari Visi & Misi",
    desc: "Tinjau poster resmi, nama pasangan calon ketua & wakil, serta program kerja mereka.",
  },
  {
    no: "03",
    title: "Pilih & Konfirmasi",
    desc: "Klik tombol PILIH CALON berposter merah-putih lalu konfirmasi. Suara sah langsung terkunci.",
  },
];

export function LoginForm({ alasan }: { alasan?: string }) {
  const router = useRouter();
  const [peran, setPeran] = useState<KategoriPemilih>("siswa");
  const [nis, setNis] = useState("");
  const [namaGuru, setNamaGuru] = useState("");
  const [error, setError] = useState<string | null>(
    alasan === "sesi" ? "Sesi pemilih telah berakhir atau tidak valid. Silakan masuk kembali." : null,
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
    <main className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8">
      <SiteHeader
        subtitle="SMK Bogor · Pemilihan Ketua & Wakil Ketua OSIS 2026/2027"
        right={
          <>
            <button
              type="button"
              onClick={() => setShowPanduan((v) => !v)}
              aria-expanded={showPanduan}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-700 shadow-sm transition hover:bg-rose-50"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Panduan Memilih</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${showPanduan ? "rotate-180" : ""}`} />
            </button>
            <Link
              href="/admin/login"
              className="hidden rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 sm:inline-flex"
            >
              Portal Panitia
            </Link>
          </>
        }
      />

      {/* Panel Panduan Interaktif */}
      {showPanduan && (
        <section className="mb-8 rounded-2xl border border-rose-200 bg-white p-6 shadow-card animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-600 text-xs font-extrabold text-white">
                ?
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Panduan Resmi Tata Cara Pemilihan</h2>
                <p className="text-[11px] text-slate-500">Ikuti 3 langkah singkat berikut untuk menyalurkan hak suara Anda</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPanduan(false)}
              className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              Tutup
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {TAHAPAN.map((t) => (
              <div key={t.no} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <span className="inline-flex rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
                  TAHAP {t.no}
                </span>
                <p className="mt-2.5 text-sm font-bold text-slate-900">{t.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Split Layout (Vercel SaaS + Institutional School Authority) */}
      <div className="grid flex-1 items-center gap-10 pb-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
        {/* Kolom Kiri: Editorial Hero & Trust Cards */}
        <section className="animate-fade-up">
          <span className="eyebrow">
            <span className="h-2 w-2 rounded-full bg-rose-600" />
            Demokrasi Sekolah · Luber &amp; Jurdil
          </span>

          <h1 className="mt-5 text-3xl font-extrabold leading-[1.14] tracking-tight text-slate-900 sm:text-5xl">
            Satu Suara untuk{" "}
            <span className="gradient-text">Pemimpin OSIS</span>{" "}
            Masa Depan.
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Portal pemungutan suara elektronik resmi SMK Bogor. Siswa masuk menggunakan{" "}
            <strong className="font-bold text-slate-800">NIS terdaftar</strong> dan Bapak/Ibu Guru menggunakan{" "}
            <strong className="font-bold text-slate-800">Nama Lengkap</strong> — seluruh suara tervalidasi dan direkap otomatis ke sistem panitia.
          </p>

          {/* 3 Pilar Sistem */}
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {KEUNGGULAN.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-rose-200 hover:shadow-md"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-xs font-extrabold text-slate-900">{title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>

          {/* Ringkasan Alur Cepat */}
          <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Alur Pemilihan Cepat
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {TAHAPAN.map((t) => (
                <div key={t.no} className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-50 text-[10px] font-extrabold text-rose-700 border border-rose-200">
                    {t.no}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-800">{t.title}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{t.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Kolom Kanan: Kartu Login Pemilih */}
        <section className="panel relative overflow-hidden border-slate-200/90 shadow-card animate-fade-up">
          {/* Garis aksen Merah Putih di tepi atas kartu */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-600 via-red-500 to-rose-400"
          />

          <div className="pt-1">
            <StepIndicator aktif={1} />
          </div>

          <div className="mt-6 text-center">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Verifikasi Bilik Suara</h2>
            <p className="mt-1 text-xs text-slate-500">Pilih kategori pemilih Anda untuk memulai</p>
          </div>

          {/* Segmented Control Siswa vs Guru */}
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/90 p-1">
            <button
              type="button"
              onClick={() => {
                setPeran("siswa");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition ${
                peran === "siswa"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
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
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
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
                    className="input pl-11 font-medium tracking-wide"
                    aria-describedby="nis-help"
                  />
                </div>
                <p id="nis-help" className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Info className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  NIS dicocokkan langsung dengan daftar DPT Siswa di Spreadsheet.
                </p>
              </div>
            ) : (
              <div>
                <label htmlFor="namaGuru" className="label">
                  Nama Lengkap Guru / Tendik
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
                    className="input pl-11 font-medium"
                    aria-describedby="guru-help"
                  />
                </div>
                <p id="guru-help" className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  Data pemilih guru dicatat terpisah dan direkap oleh panitia.
                </p>
              </div>
            )}

            <button type="submit" className="btn mt-2" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              <span>{loading ? "Memverifikasi Hak Pilih..." : "Masuk Bilik Suara"}</span>
              {!loading && <ArrowRight className="ml-auto h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
            <a
              href={kontak}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-500 transition hover:text-rose-600"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>Hubungi Panitia</span>
            </a>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
              <LockKeyhole className="h-3 w-3 text-emerald-600" />
              Sesi Terenkripsi
            </span>
          </div>
        </section>
      </div>

      <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 py-4 text-xs text-slate-500 sm:flex-row">
        <p>© 2026 Komisi Pemilihan OSIS · SMK Bogor</p>
        <p className="text-[11px] text-slate-400">
          Satu Pemilih Satu Suara · Cookie HttpOnly &amp; HMAC-SHA256 · Terhubung Google Sheets
        </p>
      </footer>
    </main>
  );
}
