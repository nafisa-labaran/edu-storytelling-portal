"use client";

import { useMemo } from "react";
import { useDataset } from "@/context/DatasetContext";
import { summarize } from "@/lib/analytics/metrics";
import { PASS_MARK } from "@/lib/constants";
import { formatPercent } from "@/lib/format";
import { KpiCard } from "./kpi-card";

export function KpiSection() {
  const { filteredRecords, sourceName } = useDataset();
  const summary = useMemo(() => summarize(filteredRecords), [filteredRecords]);

  return (
    <section>
      <p className="mb-3 text-xs text-muted-foreground">Data: {sourceName}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total students"
          value={String(summary.students)}
          hint="Distinct students in the data"
        />
        <KpiCard
          title="Average score"
          value={formatPercent(summary.average)}
          highlight
          hint="Mean of all results, as a percentage"
        />
        <KpiCard
          title="Pass rate"
          value={formatPercent(summary.passRate)}
          hint={`% of results at or above ${PASS_MARK}%`}
        />
        <KpiCard
          title="Results"
          value={String(summary.n)}
          hint="Student-subject-term records"
        />
      </div>
    </section>
  );
}
