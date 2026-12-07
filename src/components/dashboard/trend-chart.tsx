"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDataset } from "@/context/DatasetContext";
import { termTrend } from "@/lib/analytics/group";
import { ChartCard } from "./chart-card";
import {
  AXIS_TICK,
  CHART_COLORS,
  GRID_STROKE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from "./chart-theme";

export function TrendChart() {
  const { filteredRecords } = useDataset();

  const data = useMemo(
    () =>
      termTrend(filteredRecords).map((t) => ({
        term: t.label,
        average: t.average === null ? null : Number(t.average.toFixed(1)),
        passRate: t.passRate === null ? null : Number(t.passRate.toFixed(1)),
      })),
    [filteredRecords],
  );

  return (
    <ChartCard
      title="Performance trend by term"
      description="Average score and pass rate across academic terms."
      isEmpty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={GRID_STROKE}
            vertical={false}
          />
          <XAxis
            dataKey="term"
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
            formatter={(value) => `${value}%`}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            type="monotone"
            dataKey="average"
            name="Average score"
            stroke={CHART_COLORS.primary}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="passRate"
            name="Pass rate"
            stroke={CHART_COLORS.secondary}
            strokeWidth={2}
            strokeDasharray="6 4" // dashed, so the lines differ without colour
            dot={{ r: 3.5, strokeWidth: 2, fill: "var(--card)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
