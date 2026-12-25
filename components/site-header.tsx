import Link from "next/link";
import { ShieldCheck } from "lucide-react";

/** Header institusional + modern SaaS: bersih, putih-merah, konsisten di seluruh halaman. */
export function SiteHeader({
  subtitle = "SMK Bogor · Tahun Ajaran 2026/2027",
  right,
}: {
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
      <Link href="/" className="group flex items-center gap-3.5 focus:outline-none">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-red-600 text-white shadow-glow ring-1 ring-rose-700/10 transition group-hover:scale-[1.03]">
          <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              PEMILU RAYA OSIS
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
              E-Voting Resmi
            </span>
          </div>
          <p className="mt-0.5 text-xs font-medium text-slate-500">{subtitle}</p>
        </div>
      </Link>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </header>
  );
}
