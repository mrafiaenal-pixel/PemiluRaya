"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Dialog konfirmasi — dark glass, tanpa dependency Radix. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
      <div
        className="absolute inset-0 bg-night-950/80 backdrop-blur-md"
        onClick={loading ? undefined : onCancel}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative w-full max-w-md animate-fade-up rounded-2xl border border-white/10 bg-night-900/95 p-6 shadow-2xl backdrop-blur-xl"
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className={cn(
            "mb-5 flex h-12 w-12 items-center justify-center rounded-xl border",
            danger
              ? "border-rose-400/30 bg-rose-500/10 text-rose-300"
              : "border-brand-400/30 bg-brand-500/10 text-brand-300",
          )}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>

        <h2 id="confirm-title" className="text-lg font-extrabold tracking-tight text-white">
          {title}
        </h2>
        <div className="mt-2 text-sm leading-relaxed text-slate-400">{description}</div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" className="btn btn-ghost sm:w-auto" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={cn("btn sm:w-auto sm:min-w-40", danger && "btn-danger")}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
