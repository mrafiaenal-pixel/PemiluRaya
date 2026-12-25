import { redirect } from "next/navigation";
import { CheckCircle2, GraduationCap, LockKeyhole, UserCheck } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { SiteHeader } from "@/components/site-header";
import { StepIndicator } from "@/components/step-indicator";
import { currentReceipt } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function ThanksPage() {
  const receipt = await currentReceipt();
  if (!receipt) redirect("/");

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5 py-6 sm:px-8">
      <SiteHeader
        subtitle="Bukti Resmi Pemungutan Suara · SMK Bogor"
        right={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            SUARA SAH TERSIMPAN
          </span>
        }
      />

      <div className="mb-8">
        <StepIndicator aktif={3} />
      </div>

      <section className="panel relative overflow-hidden border-slate-200/90 text-center shadow-card animate-fade-up">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-600 via-red-500 to-rose-400"
        />

        <div className="mx-auto mb-5 mt-2 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600 shadow-sm">
          <CheckCircle2 className="h-9 w-9" strokeWidth={2.2} />
        </div>

        <span className="eyebrow">Pemilihan Selesai</span>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Terima Kasih Atas <span className="gradient-text">Partisipasi Anda</span>
        </h1>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
          Suara atas nama <strong className="text-slate-900">{receipt.nama}</strong> ({receipt.nis}) telah resmi tercatat ke Google Spreadsheet panitia.
        </p>

        {/* Kartu Bukti Pilihan */}
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-rose-200 bg-rose-50/50 p-5 text-left">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
              Pilihan Ketua &amp; Wakil OSIS
            </p>
            <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-0.5 text-[11px] font-bold text-rose-700">
              {receipt.peran === "guru" ? (
                <UserCheck className="h-3.5 w-3.5" />
              ) : (
                <GraduationCap className="h-3.5 w-3.5" />
              )}
              {receipt.peran === "guru" ? "Dewan Guru" : "Siswa"}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-base font-extrabold text-white shadow-sm">
              {receipt.noUrut}
            </span>
            <div>
              <p className="text-xs font-bold text-rose-600">Pasangan Nomor Urut {receipt.noUrut}</p>
              <p className="text-base font-extrabold text-slate-900">{receipt.namaPasangan}</p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-6 flex max-w-md items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="text-xs leading-relaxed text-slate-600">
            Sesi bilik suara langsung dikunci dan ditutup otomatis untuk mencegah pemilihan ganda (single-vote protection).
          </p>
        </div>

        <div className="mt-7 flex justify-center">
          <LogoutButton
            endpoint="/api/session/logout"
            label="Selesai & Keluar Bilik Suara"
            className="btn max-w-xs text-white hover:bg-rose-700 hover:text-white"
          />
        </div>
      </section>
    </main>
  );
}
