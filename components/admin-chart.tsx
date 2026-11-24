"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Rekap } from "@/types";

export function AdminChart({ rekap }: { rekap: Rekap }) {
  const data = rekap.items.map((item) => ({
    name: `${item.noUrut} · ${item.nama.split(" & ")[0] ?? item.nama}`,
    suara: item.suara,
  }));

  return (
    <div className="h-72 w-full sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 28, right: 12, bottom: 8, left: -16 }} barCategoryGap="32%">
          <defs>
            <linearGradient id="suaraGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="rgba(148,163,184,0.14)" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#94a3b8", fontWeight: 600 }}
            axisLine={false}
            tickLine={false}
            dy={8}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(34,211,238,0.06)" }}
            formatter={(value: number) => [`${value} suara`, "Perolehan"]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.1)",
              background: "rgba(11,15,25,0.95)",
              color: "#f8fafc",
              fontSize: 12,
              boxShadow: "0 20px 50px -20px rgba(0,0,0,0.8)",
            }}
            labelStyle={{ color: "#94a3b8", marginBottom: 4 }}
          />
          <Bar dataKey="suara" fill="url(#suaraGradient)" radius={[8, 8, 2, 2]} maxBarSize={76}>
            <LabelList dataKey="suara" position="top" fill="#e2e8f0" fontSize={12} fontWeight={700} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
