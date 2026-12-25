"use client";

import { Check, UserCheck, Users } from "lucide-react";
import type { Calon } from "@/types";
import { cn, initials } from "@/lib/utils";

export function CalonCard({
  calon,
  selected,
  disabled,
  onSelect,
}: {
  calon: Calon;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const namaPasangan = `${calon.namaCalon} & ${calon.namaWakil}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-white p-5 text-left transition-all duration-200",
        "hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 focus:ring-offset-white",
        selected
          ? "border-rose-600 shadow-glow-lg ring-2 ring-rose-500/25"
          : "border-slate-200/90 shadow-sm hover:border-rose-300 hover:shadow-card",
        disabled && "cursor-not-allowed opacity-60 hover:translate-y-0",
      )}
    >
      {/* Aksen garis atas merah-putih */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 h-1.5 transition-colors",
          selected
            ? "bg-gradient-to-r from-rose-600 via-red-500 to-rose-600"
            : "bg-slate-100 group-hover:bg-rose-200",
        )}
      />

      {/* Badge ceklis saat terpilih */}
      {selected && (
        <span className="absolute right-4 top-5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white shadow-md ring-2 ring-white">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
      )}

      {/* Header Nomor Urut */}
      <div className="mb-4 mt-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-extrabold tabular-nums transition shadow-sm",
              selected
                ? "bg-rose-600 text-white"
                : "border border-rose-200 bg-rose-50 text-rose-700 group-hover:bg-rose-100",
            )}
          >
            {calon.noUrut}
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-rose-600">
              Pasangan Calon
            </p>
            <p className="text-sm font-extrabold text-slate-900">Nomor Urut {calon.noUrut}</p>
          </div>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          OSIS 2026
        </span>
      </div>

      {/* Frame Poster Kandidat */}
      <div className="relative mb-4 flex h-64 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
        {calon.posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={calon.posterUrl}
            alt={`Poster Resmi ${namaPasangan}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center gap-2.5 p-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600">
              <Users className="h-7 w-7" />
            </div>
            <span className="text-lg font-extrabold tracking-widest text-slate-700">
              {initials(namaPasangan)}
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
              Poster Kandidat Resmi
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-900/35 to-transparent" />
        <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-white/95 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-rose-700 shadow-sm backdrop-blur">
          PASLON {calon.noUrut}
        </span>
      </div>

      {/* Identitas & Visi Misi */}
      <div className="flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h3 className="text-lg font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-rose-700">
            {calon.namaCalon}
          </h3>
          <span className="text-xs font-semibold text-slate-400">&amp;</span>
          <span className="text-base font-bold text-slate-700">{calon.namaWakil}</span>
        </div>

        <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Visi &amp; Misi</p>
          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">
            {calon.visiMisi ||
              "Mewujudkan OSIS yang aktif, kreatif, transparan, dan berintegritas tinggi bagi seluruh warga sekolah."}
          </p>
        </div>
      </div>

      {/* Tombol Pilih Merah-Putih dengan Mini Poster Kandidat */}
      <span
        className={cn(
          "mt-5 flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 transition-all",
          selected
            ? "border-rose-600 bg-rose-600 text-white shadow-glow"
            : "border-rose-200 bg-white text-slate-800 shadow-sm group-hover:border-rose-400 group-hover:bg-rose-50/60",
        )}
      >
        <span className="flex items-center gap-2.5 pl-0.5">
          {/* Foto mini poster calon di dalam tombol pilih */}
          <span
            className={cn(
              "relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border shadow-sm",
              selected ? "border-white/50 bg-rose-700" : "border-slate-200 bg-slate-100",
            )}
          >
            {calon.posterUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={calon.posterUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className={cn("text-xs font-extrabold", selected ? "text-white" : "text-rose-700")}>
                {calon.noUrut}
              </span>
            )}
          </span>
          <span className="text-left">
            <span
              className={cn(
                "block text-xs font-extrabold tracking-wide",
                selected ? "text-white" : "text-rose-700",
              )}
            >
              {selected ? `TERPILIH · NO. ${calon.noUrut}` : `PILIH CALON NO. ${calon.noUrut}`}
            </span>
            <span
              className={cn(
                "block text-[11px] font-medium leading-tight",
                selected ? "text-rose-100" : "text-slate-500",
              )}
            >
              {calon.namaCalon}
            </span>
          </span>
        </span>

        <span
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-extrabold shadow-sm transition",
            selected
              ? "bg-white text-rose-700"
              : "bg-rose-600 text-white group-hover:bg-rose-700",
          )}
        >
          {selected ? <Check className="h-4 w-4" strokeWidth={3} /> : <UserCheck className="h-4 w-4" />}
          <span>{selected ? "Dipilih" : "Pilih"}</span>
        </span>
      </span>
    </button>
  );
}
