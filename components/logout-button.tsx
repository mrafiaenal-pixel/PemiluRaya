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
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-60",
        className,
      )}
    >
      <LogOut className="h-4 w-4" />
      {loading ? "Keluar..." : label}
    </button>
  );
}
