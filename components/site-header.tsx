import { ShieldCheck } from "lucide-react";

/** Header brand sederhana, bersih bernuansa putih-merah */
export function SiteHeader({
  subtitle = "SMK Bogor · Tahun Ajaran 2026/2027",
  right,
}: {
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
      <div className="flex items-center gap-3">
        <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-red-600 text-white shadow-md">
          <ShieldCheck className="h-6 w-6" strokeWidth={2.4} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-extrabold tracking-tight text-slate-900">
              PEMILU RAYA OSIS
            </h1>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
              E-VOTING
            </span>
          </div>
          <p className="text-xs font-medium text-slate-500">{subtitle}</p>
        </div>
      </div>
      {right}
    </header>
  );
}
