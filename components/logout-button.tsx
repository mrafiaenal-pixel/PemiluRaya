"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { clientFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

export function LogoutButton({
  endpoint,
  label = "Keluar",
  className,
}: {
  endpoint: "/api/session/logout" | "/api/admin/logout";
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function keluar() {
    setLoading(true);
    try {
      await clientFetch(endpoint, { method: "POST" });
      router.replace(endpoint.includes("admin") ? "/admin/login" : "/");
      router.refresh();
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={keluar}
      disabled={loading}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 disabled:opacity-60",
        className,
      )}
    >
      <LogOut className="h-4 w-4" />
      {loading ? "Keluar..." : label}
    </button>
  );
}
