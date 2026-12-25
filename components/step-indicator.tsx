import { BadgeCheck, Check, IdCard, Vote } from "lucide-react";
import { cn } from "@/lib/utils";

const LANGKAH = [
  { no: 1, label: "Verifikasi", Icon: IdCard },
  { no: 2, label: "Bilik Suara", Icon: Vote },
  { no: 3, label: "Selesai", Icon: BadgeCheck },
];

/** Indikator 3 langkah pemilihan: Verifikasi -> Bilik Suara -> Selesai. */
export function StepIndicator({ aktif }: { aktif: 1 | 2 | 3 }) {
  return (
    <ol className="mx-auto flex w-full max-w-md items-start justify-between" aria-label="Progres pemilihan">
      {LANGKAH.map(({ no, label, Icon }, i) => {
        const selesai = no < aktif;
        const current = no === aktif;
        return (
          <li key={no} className="relative flex flex-1 flex-col items-center gap-2">
            {i < LANGKAH.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-[calc(50%+22px)] right-[calc(-50%+22px)] top-4 h-0.5 transition-colors",
                  selesai ? "bg-rose-600" : "bg-slate-200",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition shadow-sm",
                current && "border-rose-600 bg-rose-600 text-white ring-4 ring-rose-100",
                selesai && "border-rose-500 bg-rose-50 text-rose-600",
                !current && !selesai && "border-slate-200 bg-white text-slate-400",
              )}
            >
              {selesai ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
            </span>
            <span
              className={cn(
                "text-[10px] font-bold uppercase tracking-wider sm:text-[11px]",
                current ? "text-rose-700" : selesai ? "text-slate-700" : "text-slate-400",
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
