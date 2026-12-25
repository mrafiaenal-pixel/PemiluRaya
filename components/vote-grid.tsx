"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import {
  AlertTriangle,
  BadgeCheck,
  GraduationCap,
  Loader2,
  LockKeyhole,
  UserCheck,
} from "lucide-react";
import { CalonCard } from "@/components/calon-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Alert } from "@/components/ui/alert";
import { SiteHeader } from "@/components/site-header";
import { StepIndicator } from "@/components/step-indicator";
import { ApiError, clientFetch, SWR_CONFIG } from "@/lib/api";
import type { ApiErrorCode, Calon, KategoriPemilih } from "@/types";

const jeda = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function VoteGrid({
  nama,
  peran = "siswa",
  calonAwal,
}: {
  nama: string;
  peran?: KategoriPemilih;
  calonAwal: Calon[];
}) {
  const router = useRouter();
  const { data: calonList, error: errorCalon } = useSWR<Calon[]>("/api/calon", {
    ...SWR_CONFIG,
    fallbackData: calonAwal,
    revalidateOnMount: false,
  });
  const { data: status } = useSWR<{ valid: boolean }>("/api/session/status", {
    ...SWR_CONFIG,
    dedupingInterval: 30_000,
  });

  const [selected, setSelected] = useState<Calon | null>(null);
  const [dialog, setDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status && !status.valid) router.replace("/?alasan=sesi");
  }, [status, router]);

  async function kirimSuara() {
    if (!selected) return;
    setDialog(false);
    setSubmitting(true);
    setError(null);

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await clientFetch("/api/vote", {
          method: "POST",
          body: JSON.stringify({ calonId: selected.id }),
        });
        router.replace("/thanks");
        router.refresh();
        return;
      } catch (err) {
        const code = (err instanceof ApiError ? err.code : "SERVER") as ApiErrorCode;

        if (code === "SIBUK" && attempt < 3) {
          setInfo(`Server sedang ramai. Mengirim ulang otomatis (${attempt}/3)...`);
          await jeda(2000);
          continue;
        }
        if (code === "TOKEN_INVALID" || code === "SUDAH_VOTE" || code === "SESI_AKTIF") {
          router.replace("/?alasan=sesi");
          return;
        }
        setError(
          code === "SIBUK"
            ? "Server tetap sibuk setelah 3 percobaan. Silakan tunggu sebentar lalu coba lagi."
            : "Suara gagal dikirim. Pilihan Anda belum tersimpan — silakan coba lagi.",
        );
        setSubmitting(false);
        return;
      }
    }
  }

  const loading = !calonList && !errorCalon;
  const gridCols = (calonList?.length ?? 0) >= 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2";

  return (
    <main className="relative mx-auto w-full max-w-6xl px-5 py-6 sm:px-8">
      <SiteHeader
        subtitle="Bilik Pemungutan Suara Online · SMK Bogor"
        right={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-pulse" />
            SESI AKTIF · 15 MENIT
          </span>
        }
      />

      <div className="mb-7">
        <StepIndicator aktif={2} />
      </div>

      {/* Kartu Identitas Pemilih Terverifikasi */}
      <div className="mb-7 flex flex-col gap-3 rounded-2xl border border-slate-200/90 border-l-4 border-l-rose-600 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600">
            {peran === "guru" ? <UserCheck className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
              {peran === "guru" ? "Pemilih Dewan Guru" : "Pemilih Siswa Terdaftar"}
            </p>
            <p className="text-sm font-extrabold text-slate-900">{nama}</p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
          <BadgeCheck className="h-4 w-4" /> Siap Menyalurkan Suara
        </span>
      </div>

      <div className="mb-7 text-center">
        <span className="eyebrow">Surat Suara Resmi</span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Pilih Pasangan Calon Ketua &amp; Wakil OSIS
        </h1>
        <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-slate-500 sm:text-sm">
          Klik pada kartu kandidat atau tombol <strong className="text-rose-700">PILIH CALON</strong> untuk menentukan pilihan, lalu konfirmasi di bilah bawah.
        </p>
      </div>

      {errorCalon && (
        <Alert variant="error" className="mb-5">
          Daftar calon belum bisa dimuat dari Spreadsheet. {errorCalon instanceof Error ? errorCalon.message : ""}
        </Alert>
      )}
      {error && (
        <Alert variant="error" className="mb-5">
          {error}
        </Alert>
      )}
      {info && (
        <Alert variant="info" className="mb-5">
          {info}
        </Alert>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-[28rem] animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        <div className={`grid gap-6 ${gridCols}`}>
          {(calonList ?? []).map((calon) => (
            <CalonCard
              key={calon.id}
              calon={calon}
              selected={selected?.id === calon.id}
              disabled={submitting}
              onSelect={() => {
                setSelected(calon);
                setError(null);
              }}
            />
          ))}
          {(calonList ?? []).length === 0 && !errorCalon && (
            <Alert variant="info" className="sm:col-span-2">
              Belum ada data calon yang ditambahkan panitia ke Sheet Calon.
            </Alert>
          )}
        </div>
      )}

      {/* Bilah Aksi Sticky Bawah */}
      <div className="sticky bottom-4 z-20 mt-8 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md sm:bottom-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="px-1 text-center sm:text-left">
            {selected ? (
              <p className="text-sm text-slate-600">
                Pilihan Anda:{" "}
                <strong className="font-extrabold text-rose-700">
                  No. {selected.noUrut} — {selected.namaCalon} &amp; {selected.namaWakil}
                </strong>
              </p>
            ) : (
              <p className="text-xs text-slate-500 sm:text-sm">
                Pilih salah satu pasangan calon di atas untuk mengaktifkan pengiriman suara.
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn w-full sm:w-auto sm:min-w-64"
            disabled={!selected || submitting}
            onClick={() => setDialog(true)}
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
            <span>{submitting ? "Mengamankan Suara..." : "Konfirmasi & Kirim Suara"}</span>
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={dialog}
        title="Konfirmasi Suara Pilihan Anda"
        confirmLabel="Ya, Kirim Suara Sekarang"
        loading={submitting}
        description={
          <>
            Anda akan memberikan suara sah kepada pasangan calon:
            <div className="my-3.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                Nomor Urut {selected?.noUrut}
              </span>
              <p className="mt-1 text-base font-extrabold text-slate-900">
                {selected?.namaCalon} &amp; {selected?.namaWakil}
              </p>
            </div>
            <span className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              Suara bersifat final, sah, dan tidak dapat diubah setelah dikirim.
            </span>
          </>
        }
        onCancel={() => setDialog(false)}
        onConfirm={kirimSuara}
      />
    </main>
  );
}
