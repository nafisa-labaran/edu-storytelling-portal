"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "@/components/dashboard/chart-card";
import {
  AXIS_TICK,
  CHART_COLORS,
  GRID_STROKE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from "@/components/dashboard/chart-theme";
import type { BreakdownRow } from "@/lib/analytics/compare";

type ComparisonChartProps = {
  rows: BreakdownRow[];
  aLabel: string;
  bLabel: string;
  breakdownLabel: string;
};

const round = (value: number | null) =>
  value === null ? null : Number(value.toFixed(1));

export function ComparisonChart({
  rows,
  aLabel,
  bLabel,
  breakdownLabel,
}: ComparisonChartProps) {
  const data = rows.map((row) => ({
    label: row.label,
    a: round(row.a.average),
    b: round(row.b.average),
  }));

  return (
    <ChartCard
      title={`Average score by ${breakdownLabel.toLowerCase()}`}
      description={`${aLabel} compared with ${bLabel}.`}
      isEmpty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={GRID_STROKE}
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            cursor={{ fill: "var(--muted)" }}
            formatter={(value) => (value === null ? "No data" : `${value}%`)}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar
            dataKey="a"
            name={aLabel}
            fill={CHART_COLORS.primary}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="b"
            name={bLabel}
            fill={CHART_COLORS.secondary}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
