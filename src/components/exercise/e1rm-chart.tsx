"use client";

import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface E1rmChartPoint {
  date: string;
  bestE1rmKg: number | null;
}

export function E1rmChart({ points }: { points: E1rmChartPoint[] }) {
  const data = points
    .filter((p) => p.bestE1rmKg !== null)
    .map((p) => ({
      date: new Date(p.date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      e1rm: Math.round((p.bestE1rmKg as number) * 10) / 10,
    }));

  if (data.length < 2) return null;

  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
        >
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11 }}
            stroke="var(--muted)"
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="var(--muted)"
            tickLine={false}
            width={40}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface-raised)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(value) => [`${value}kg`, "e1RM"]}
          />
          <Line
            type="monotone"
            dataKey="e1rm"
            stroke="var(--accent)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--accent)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
