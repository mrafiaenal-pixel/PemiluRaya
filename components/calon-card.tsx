"use client";

import { Check, Sparkles, UserCheck, Users } from "lucide-react";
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
    <div
      onClick={() => {
        if (!disabled) onSelect();
      }}
      className={cn(
        "group relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border bg-white p-5 text-left transition-all duration-200 shadow-sm",
        "hover:-translate-y-1 hover:shadow-md",
        selected
          ? "border-rose-500 ring-2 ring-rose-500/30 shadow-md"
          : "border-slate-200 hover:border-rose-300",
        disabled && "cursor-not-allowed opacity-60 hover:translate-y-0",
      )}
    >
      {/* Badge Terpilih */}
      {selected && (
        <span className="absolute right-4 top-4 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-white shadow-sm ring-2 ring-white">
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
      )}

      {/* Header Nomor Urut */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base font-extrabold shadow-sm transition",
              selected
                ? "bg-rose-600 text-white"
                : "border border-rose-200 bg-rose-50 text-rose-600 group-hover:bg-rose-100",
            )}
          >
            {calon.noUrut}
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Pasangan Calon</p>
            <p className="text-sm font-extrabold text-slate-800">Nomor Urut {calon.noUrut}</p>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
          OSIS 2026
        </span>
      </div>

      {/* Frame Poster Foto Kandidat */}
      <div className="relative mb-4 flex h-60 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        {calon.posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={calon.posterUrl}
            alt={`Poster Resmi ${namaPasangan}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 p-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <Users className="h-7 w-7" />
            </div>
            <span className="text-base font-bold text-slate-700">{initials(namaPasangan)}</span>
            <span className="text-[11px] text-slate-400">Poster Calon</span>
          </div>
        )}
      </div>

      {/* Nama & Visi Misi */}
      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-rose-600 transition-colors">
        {namaPasangan}
      </h3>
      <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-600">
        {calon.visiMisi || "Mewujudkan OSIS yang aktif, solutif, dan berintegritas tinggi bagi seluruh siswa."}
      </p>

      {/* Tombol Pilih Kandidat Desain Putih-Merah dengan Miniatur Foto Poster */}
      <div
        className={cn(
          "mt-5 flex w-full items-center justify-between gap-3 rounded-xl border p-2 transition-all shadow-sm",
          selected
            ? "border-rose-500 bg-rose-50/50"
            : "border-slate-200 bg-white hover:border-rose-300",
        )}
      >
        <div className="flex items-center gap-2.5 pl-1">
          {/* Avatar foto poster kandidat di tombol */}
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-sm">
            {calon.posterUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={calon.posterUrl}
                alt={namaPasangan}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-xs font-bold text-slate-600">
                {calon.noUrut}
              </span>
            )}
          </div>
          <div className="text-left">
            <p className={cn("text-xs font-black tracking-wide", selected ? "text-rose-600" : "text-slate-800")}>
              {selected ? `TERPILIH NO. ${calon.noUrut}` : `PILIH CALON NO. ${calon.noUrut}`}
            </p>
            <p className="text-[11px] text-slate-500 leading-tight">
              {calon.namaCalon}
            </p>
          </div>
        </div>

        {/* Tombol aksi merah putih */}
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold shadow-sm transition",
            selected
              ? "bg-rose-600 text-white hover:bg-rose-700"
              : "border border-rose-300 bg-white text-rose-600 hover:bg-rose-50",
          )}
        >
          {selected ? <Check className="h-4 w-4" strokeWidth={3} /> : <UserCheck className="h-4 w-4" />}
          <span>{selected ? "Dipilih" : "Pilih"}</span>
        </button>
      </div>
    </div>
  );
}
