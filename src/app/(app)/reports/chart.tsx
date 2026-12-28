"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { money } from "@/lib/money";

const short = (paise: number) => { const r = paise / 100; return r >= 1e7 ? `₹${+(r / 1e7).toFixed(1)}Cr` : r >= 1e5 ? `₹${+(r / 1e5).toFixed(1)}L` : r >= 1000 ? `₹${+(r / 1000).toFixed(1)}K` : `₹${r}`; };

export default function MoneyChart({ data }: { data: { name: string; received: number; spent: number }[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Bar chart of money received and spent for each month. The same numbers are in the table on the Reports page.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ left: 0, right: 4, top: 4 }}>
          <CartesianGrid vertical={false} stroke="#e3e8f1" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5b6b84" }} />
          <YAxis width={56} tickLine={false} axisLine={false} tickFormatter={short} tick={{ fontSize: 12, fill: "#5b6b84" }} />
          <Tooltip cursor={{ fill: "#f5f7fb" }} formatter={(value) => money(Number(value))} contentStyle={{ borderRadius: 12, borderColor: "#e3e8f1", fontSize: 13 }} itemStyle={{ color: "#17243b" }} />
          <Legend iconType="circle" iconSize={8} formatter={(value) => <span style={{ color: "#17243b", fontSize: 13 }}>{value}</span>} />
          <Bar name="Received" dataKey="received" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          <Bar name="Spent" dataKey="spent" fill="#eb6834" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
