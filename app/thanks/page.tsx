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
    <main className="relative mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5 py-7 sm:px-8">
      <SiteHeader
        subtitle="Bukti Resmi Pemungutan Suara"
        right={
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm">
            SUARA RESMI TERSIMPAN
          </span>
        }
      />

      <div className="mb-8">
        <StepIndicator aktif={3} />
      </div>

      <section className="panel border-slate-200 text-center shadow-card animate-fade-up">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shadow-sm">
          <CheckCircle2 className="h-9 w-9" strokeWidth={2.4} />
        </div>

        <span className="eyebrow">
          Pemilihan Sukses
        </span>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Terima Kasih Atas <span className="text-rose-600">Partisipasi Anda!</span>
        </h1>
        <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-slate-500">
          Suara atas nama <strong className="text-slate-800">{receipt.nama}</strong> ({receipt.nis}) telah resmi tercatat di spreadsheet panitia pemilu.
        </p>

        {/* Kartu Bukti Pilihan */}
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-rose-200 bg-rose-50/50 p-5 text-left">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
              Pilihan Calon Ketua &amp; Wakil OSIS
            </p>
            <span className="inline-flex items-center gap-1 rounded-md bg-white border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
              {receipt.peran === "guru" ? <UserCheck className="h-3.5 w-3.5" /> : <GraduationCap className="h-3.5 w-3.5" />}
              {receipt.peran === "guru" ? "Dewan Guru" : "Siswa"}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white text-base font-extrabold shadow-sm">
              {receipt.noUrut}
            </span>
            <div>
              <p className="text-xs font-semibold text-rose-600">Kandidat No. {receipt.noUrut}</p>
              <p className="text-base font-bold text-slate-900">{receipt.namaPasangan}</p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-6 flex max-w-md items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="text-xs leading-relaxed text-slate-600">
            Sesi bilik suara Anda langsung ditutup otomatis untuk menjamin keamanan suara dan mencegah pemilihan ganda.
          </p>
        </div>

        <div className="mt-7 flex justify-center">
          <LogoutButton
            endpoint="/api/session/logout"
            label="Selesai &amp; Keluar dari Bilik Suara"
            className="btn max-w-xs font-bold"
          />
        </div>
      </section>
    </main>
  );
}
