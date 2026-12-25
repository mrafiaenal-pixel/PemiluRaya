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
              <stop offset="0%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#9f1239" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: "#334155", fontWeight: 700 }}
            axisLine={false}
            tickLine={false}
            dy={8}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(225,29,72,0.06)" }}
            formatter={(value: number) => [`${value} suara`, "Perolehan"]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: 12,
              fontWeight: 600,
              boxShadow: "0 12px 30px -10px rgba(15,23,42,0.15)",
            }}
            labelStyle={{ color: "#e11d48", fontWeight: 800, marginBottom: 4 }}
          />
          <Bar dataKey="suara" fill="url(#suaraGradient)" radius={[10, 10, 2, 2]} maxBarSize={80}>
            <LabelList dataKey="suara" position="top" fill="#0f172a" fontSize={13} fontWeight={800} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
