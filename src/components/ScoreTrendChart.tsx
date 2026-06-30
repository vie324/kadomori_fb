"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendPoint {
  date: string;
  score: number;
}

export function ScoreTrendChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        グラフを表示するデータがまだありません。
      </p>
    );
  }
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ecdcab" />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#7a5616" }} />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 12, fill: "#7a5616" }}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #ecdcab",
              fontSize: 12,
            }}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#b8860b"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "#d4af37" }}
            activeDot={{ r: 5, fill: "#b8860b" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
