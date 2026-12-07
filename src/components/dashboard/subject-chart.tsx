"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDataset } from "@/context/DatasetContext";
import { summarizeBy } from "@/lib/analytics/group";
import { ChartCard } from "./chart-card";
import {
  AXIS_TICK,
  CHART_COLORS,
  GRID_STROKE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from "./chart-theme";

export function SubjectChart() {
  const { filteredRecords } = useDataset();

  const data = useMemo(
    () =>
      summarizeBy(filteredRecords, "subject")
        .filter((g) => g.average !== null)
        .map((g) => ({
          subject: g.label,
          average: Number((g.average ?? 0).toFixed(1)),
        })),
    [filteredRecords],
  );

  return (
    <ChartCard
      title="Average score by subject"
      description="Mean percentage across all classes and terms."
      isEmpty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={GRID_STROKE}
            vertical={false}
          />
          <XAxis
            dataKey="subject"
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
            formatter={(value) => `${value}%`}
          />
          <Bar
            dataKey="average"
            name="Average"
            fill={CHART_COLORS.primary}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
