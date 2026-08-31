"use client";

import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { kgToLb } from "@/lib/domain/units";

export interface BodyweightChartPoint {
  measuredAt: string;
  weightKg: number;
}

export function BodyweightChart({
  points,
  unit,
}: {
  points: BodyweightChartPoint[];
  unit: "kg" | "lb";
}) {
  const data = points.map((p) => ({
    date: new Date(p.measuredAt).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    weight:
      Math.round((unit === "lb" ? kgToLb(p.weightKg) : p.weightKg) * 10) / 10,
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
            domain={["dataMin - 1", "dataMax + 1"]}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface-raised)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(value) => [`${value}${unit}`, "Weight"]}
          />
          <Line
            type="monotone"
            dataKey="weight"
            stroke="var(--accent)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--accent)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
