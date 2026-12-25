"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import useSWR from "swr";
import {
  Activity,
  ArrowUpRight,
  GraduationCap,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  Vote,
  Wrench,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { LogoutButton } from "@/components/logout-button";
import { SiteHeader } from "@/components/site-header";
import { clientFetch } from "@/lib/api";
import { formatWaktu } from "@/lib/utils";
import type { BelumVote, LogEntry, Rekap } from "@/types";

const AdminChart = dynamic(() => import("@/components/admin-chart").then((m) => m.AdminChart), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-xl bg-slate-100" />,
});

type StatProps = {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  accent?: "rose" | "emerald" | "amber" | "blue";
};

const ICON_STYLE: Record<NonNullable<StatProps["accent"]>, string> = {
  rose: "border-rose-200 bg-rose-50 text-rose-600",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-600",
  amber: "border-amber-200 bg-amber-50 text-amber-600",
  blue: "border-blue-200 bg-blue-50 text-blue-600",
};

function Stat({ label, value, hint, icon, accent = "rose" }: StatProps) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${ICON_STYLE[accent]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight tabular-nums text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

export function AdminDashboard({ username }: { username: string }) {
  const { data: rekap, error: errRekap, mutate: mutateRekap } = useSWR<Rekap>("/api/admin/rekap");
  const { data: belum, error: errBelum, mutate: mutateBelum } = useSWR<BelumVote[]>("/api/admin/belum-vote");
  const { data: log, error: errLog, mutate: mutateLog } = useSWR<LogEntry[]>("/api/admin/log");
  const [cari, setCari] = useState("");
  const [filterPeran, setFilterPeran] = useState<"all" | "siswa" | "guru">("all");
  const [target, setTarget] = useState<BelumVote | null>(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetPesan, setResetPesan] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const daftarBelum = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (belum ?? [])
      .filter((s) => (filterPeran === "all" ? true : (s.peran || "siswa") === filterPeran))
      .filter(
        (s) =>
          !q ||
          s.nis.toLowerCase().includes(q) ||
          s.nama.toLowerCase().includes(q) ||
          s.kelas.toLowerCase().includes(q),
      );
  }, [belum, cari, filterPeran]);

  async function refresh() {
    await Promise.all([mutateRekap(), mutateBelum(), mutateLog()]);
  }

  async function resetSiswa() {
    if (!target) return;
    setResetLoading(true);
    setResetPesan(null);
    try {
      const result = await clientFetch<{ nis: string; status: string }>("/api/admin/reset", {
        method: "POST",
        body: JSON.stringify({ nis: target.nis, peran: target.peran || "siswa" }),
      });
      setResetPesan({
        type: "success",
        text: `Status pemilih ${result.nis} berhasil direset menjadi ${result.status}.`,
      });
      setTarget(null);
      await refresh();
    } catch (error) {
      setResetPesan({
        type: "error",
        text: error instanceof Error ? error.message : "Gagal mereset status pemilih.",
      });
      setTarget(null);
    } finally {
      setResetLoading(false);
    }
  }

  const totalDpt = rekap?.totalDpt ?? 0;
  const totalSuara = rekap?.totalSuara ?? 0;

  return (
    <main className="relative mx-auto w-full max-w-6xl px-5 py-6 sm:px-8">
      <SiteHeader
        subtitle="Dashboard Rekapitulasi Pemilihan & Log Keamanan"
        right={
          <LogoutButton
            endpoint="/api/admin/logout"
            label="Keluar"
            className="border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
          />
        }
      />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Google Spreadsheet Terhubung
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Rekapitulasi <span className="gradient-text">Pemilu Raya OSIS</span>
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Panitia Admin: <strong className="text-slate-700">{username}</strong> · SMK Bogor
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Segarkan Data
        </button>
      </div>

      {(errRekap || errBelum || errLog) && (
        <Alert variant="error" className="mb-5">
          Sebagian data gagal disinkronkan.{" "}
          {errRekap instanceof Error ? errRekap.message : "Periksa koneksi Google Apps Script."}
        </Alert>
      )}
      {resetPesan && (
        <Alert variant={resetPesan.type} className="mb-5">
          {resetPesan.text}
        </Alert>
      )}

      {/* Kartu Statistik Utama */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Total DPT Pemilih"
          value={totalDpt.toLocaleString("id-ID")}
          hint="Siswa & Guru terdaftar"
          icon={<Users className="h-4 w-4" />}
          accent="blue"
        />
        <Stat
          label="Total Suara Masuk"
          value={totalSuara.toLocaleString("id-ID")}
          hint="Suara sah tercatat"
          icon={<Vote className="h-4 w-4" />}
          accent="emerald"
        />
        <Stat
          label="Tingkat Partisipasi"
          value={`${rekap?.persentase ?? 0}%`}
          hint="Dari seluruh DPT"
          icon={<ArrowUpRight className="h-4 w-4" />}
          accent="rose"
        />
        <Stat
          label="Belum Memilih"
          value={(belum?.length ?? 0).toLocaleString("id-ID")}
          hint="Perlu pengingat"
          icon={<Users className="h-4 w-4" />}
          accent="amber"
        />
      </section>

      {/* Breakdown Siswa vs Guru */}
      <section className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Partisipasi Siswa</p>
              <p className="text-base font-extrabold tabular-nums text-slate-900">
                {rekap?.suaraSiswa ?? 0}{" "}
                <span className="text-xs font-medium text-slate-400">/ {rekap?.totalSiswa ?? 0} Siswa</span>
              </p>
            </div>
          </div>
          <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-extrabold tabular-nums text-rose-700">
            {rekap?.totalSiswa ? Math.round(((rekap.suaraSiswa || 0) / rekap.totalSiswa) * 100) : 0}%
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Partisipasi Dewan Guru</p>
              <p className="text-base font-extrabold tabular-nums text-slate-900">
                {rekap?.suaraGuru ?? 0}{" "}
                <span className="text-xs font-medium text-slate-400">/ {rekap?.totalGuru ?? 0} Guru</span>
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold tabular-nums text-emerald-700">
            {rekap?.totalGuru ? Math.round(((rekap.suaraGuru || 0) / rekap.totalGuru) * 100) : 0}%
          </span>
        </div>
      </section>

      {/* Grafik Perolehan Suara */}
      <section className="glass mt-5 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">Perbandingan Perolehan Suara</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Sumber: Google Spreadsheet &amp; CacheService · Diperbarui {formatWaktu(rekap?.updatedAt ?? "")}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-pulse" />
            LIVE REKAPITULASI
          </span>
        </div>
        {rekap ? <AdminChart rekap={rekap} /> : <div className="h-80 animate-pulse rounded-xl bg-slate-100" />}
      </section>

      {/* Tabel Daftar Belum Vote */}
      <section className="glass mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white p-4 sm:p-5">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">Daftar Belum Memilih</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pantau siswa &amp; guru yang belum memilih atau mengalami sesi nyangkut.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "siswa", label: "Siswa" },
                  { id: "guru", label: "Guru" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterPeran(tab.id)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    filterPeran === tab.id ? "bg-white text-rose-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="relative block w-full sm:w-56">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari nama / NIS / kelas"
                className="input py-2 pl-9 text-xs"
              />
            </label>
          </div>
        </div>

        <div className="max-h-80 overflow-auto">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50">
              <tr>
                <th className="table-th">Kategori</th>
                <th className="table-th">NIS / Identitas</th>
                <th className="table-th">Nama Lengkap</th>
                <th className="table-th">Kelas / Jabatan</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {daftarBelum.map((pemilih) => (
                <tr key={`${pemilih.nis}-${pemilih.peran}`} className="transition hover:bg-slate-50/80">
                  <td className="table-td">
                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {pemilih.peran === "guru" ? (
                        <UserCheck className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <GraduationCap className="h-3 w-3 text-rose-600" />
                      )}
                      {pemilih.peran === "guru" ? "Guru" : "Siswa"}
                    </span>
                  </td>
                  <td className="table-td font-bold text-slate-900">{pemilih.nis}</td>
                  <td className="table-td font-medium">{pemilih.nama}</td>
                  <td className="table-td text-slate-500">{pemilih.kelas}</td>
                  <td className="table-td">
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                      {pemilih.status === "voting" ? "Sesi Aktif" : "Belum Memilih"}
                    </span>
                  </td>
                  <td className="table-td text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setResetPesan(null);
                        setTarget(pemilih);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                    >
                      <Wrench className="h-3 w-3" /> Reset Sesi
                    </button>
                  </td>
                </tr>
              ))}
              {daftarBelum.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    Tidak ada pemilih yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Log Aktivitas Keamanan */}
      <section className="glass mt-5 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-white p-4 sm:p-5">
          <Activity className="h-4 w-4 text-rose-600" />
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">Log Aktivitas &amp; Keamanan</h2>
          <span className="ml-auto text-xs font-medium text-slate-400">50 catatan terakhir</span>
        </div>
        <div className="max-h-72 overflow-auto">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50">
              <tr>
                <th className="table-th">Waktu (WIB)</th>
                <th className="table-th">Identitas / Akun</th>
                <th className="table-th">Aksi</th>
                <th className="table-th">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {(log ?? []).map((entry, i) => (
                <tr key={`${entry.timestamp}-${i}`} className="transition hover:bg-slate-50/80">
                  <td className="table-td text-xs text-slate-500">{formatWaktu(entry.timestamp)}</td>
                  <td className="table-td font-bold text-slate-800">{entry.nis}</td>
                  <td className="table-td">
                    <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      {entry.aksi}
                    </span>
                  </td>
                  <td className="table-td max-w-xs truncate text-xs text-slate-600">{entry.detail || "-"}</td>
                </tr>
              ))}
              {(log ?? []).length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-xs text-slate-500">
                    Belum ada log aktivitas tercatat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(target)}
        danger
        loading={resetLoading}
        title="Reset Status Sesi Pemilih"
        confirmLabel="Ya, Reset Sekarang"
        description={
          <>
            Anda akan mereset status <strong className="text-slate-900">{target?.nama} ({target?.nis})</strong>.
            <span className="mt-2 block text-xs text-slate-500">
              Sesi aktif atau suara terkait akan dikembalikan ke status &apos;belum&apos;. Aksi ini tercatat dalam log keamanan panitia.
            </span>
          </>
        }
        onCancel={() => setTarget(null)}
        onConfirm={resetSiswa}
      />
    </main>
  );
}
