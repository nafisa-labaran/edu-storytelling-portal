"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "@/components/layout/empty-state";
import { useDataset } from "@/context/DatasetContext";
import { compareBreakdown, compareGroups } from "@/lib/analytics/compare";
import type { FilterOptions } from "@/lib/analytics/filters";
import type { GroupKey } from "@/lib/analytics/group";
import { CompareControls, DIMENSION_LABELS, DIMENSIONS } from "./compare-controls";
import { ComparisonChart } from "./comparison-chart";
import { ComparisonSummary } from "./comparison-summary";
import { ComparisonTable } from "./comparison-table";

function optionsFor(options: FilterOptions, key: GroupKey): string[] {
  if (key === "class") return options.classes;
  if (key === "subject") return options.subjects;
  return options.terms;
}

const firstOtherDimension = (key: GroupKey) =>
  DIMENSIONS.find((d) => d !== key) as GroupKey;

export function CompareView() {
  // Comparison uses the whole dataset; dashboard filters do not apply here.
  const { records, filterOptions, sourceName } = useDataset();

  const [dimension, setDimension] = useState<GroupKey>("class");
  const [breakdown, setBreakdown] = useState<GroupKey>("subject");
  const [selectedA, setSelectedA] = useState<string | null>(null);
  const [selectedB, setSelectedB] = useState<string | null>(null);

  // Resolve the selection against the current options, so a stale choice
  // (e.g. after the dataset changes) falls back to a valid default.
  const groupOptions = optionsFor(filterOptions, dimension);
  const groupA =
    selectedA !== null && groupOptions.includes(selectedA)
      ? selectedA
      : (groupOptions[0] ?? null);
  const groupB =
    selectedB !== null && groupOptions.includes(selectedB) && selectedB !== groupA
      ? selectedB
      : (groupOptions.find((o) => o !== groupA) ?? null);

  const comparison = useMemo(
    () =>
      groupA !== null && groupB !== null
        ? compareGroups(records, dimension, groupA, groupB)
        : null,
    [records, dimension, groupA, groupB]
  );

  const rows = useMemo(
    () =>
      groupA !== null && groupB !== null
        ? compareBreakdown(records, dimension, groupA, groupB, breakdown)
        : [],
    [records, dimension, groupA, groupB, breakdown]
  );

  const changeDimension = (next: GroupKey) => {
    setDimension(next);
    setSelectedA(null);
    setSelectedB(null);
    setBreakdown(firstOtherDimension(next));
  };

  const swap = () => {
    setSelectedA(groupB);
    setSelectedB(groupA);
  };

  const controls = (
    <CompareControls
      dimension={dimension}
      groupA={groupA ?? ""}
      groupB={groupB ?? ""}
      breakdown={breakdown}
      groupOptions={groupOptions}
      onDimensionChange={changeDimension}
      onGroupAChange={setSelectedA}
      onGroupBChange={setSelectedB}
      onBreakdownChange={setBreakdown}
      onSwap={swap}
    />
  );

  if (groupA === null || groupB === null || comparison === null) {
    return (
      <>
        {controls}
        <div className="rounded-lg border bg-card p-6">
          <EmptyState
            message={`The data has fewer than two values for ${DIMENSION_LABELS[
              dimension
            ].toLowerCase()}, so there is nothing to compare. Choose another dimension.`}
          />
        </div>
      </>
    );
  }

  const breakdownLabel = DIMENSION_LABELS[breakdown];

  return (
    <>
      {controls}
      <p className="mb-3 text-xs text-muted-foreground">
        Data: {sourceName}. Uses all records; dashboard filters do not apply.
      </p>
      <ComparisonSummary comparison={comparison} />
      <div className="mt-6 grid gap-4">
        <ComparisonChart
          rows={rows}
          aLabel={groupA}
          bLabel={groupB}
          breakdownLabel={breakdownLabel}
        />
        <ComparisonTable
          rows={rows}
          aLabel={groupA}
          bLabel={groupB}
          breakdownLabel={breakdownLabel}
        />
      </div>
    </>
  );
}
