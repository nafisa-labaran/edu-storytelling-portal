import type { AcademicRecord } from "@/lib/types";
import { summarize, type Summary } from "./metrics";
import { compareLabels, difference, type GroupKey, type GroupSummary } from "./group";

export type Comparison = {
  a: GroupSummary;
  b: GroupSummary;
  /** Average of A minus average of B, in percentage points. */
  averageDiff: number | null;
  /** Pass rate of A minus pass rate of B, in percentage points. */
  passRateDiff: number | null;
};

export type BreakdownRow = {
  label: string;
  a: Summary;
  b: Summary;
  averageDiff: number | null;
  passRateDiff: number | null;
};

function diffs(a: Summary, b: Summary) {
  return {
    averageDiff: difference(a.average, b.average),
    passRateDiff: difference(a.passRate, b.passRate),
  };
}

/** Compares two groups (e.g. two classes) on the same dimension. */
export function compareGroups(
  records: AcademicRecord[],
  key: GroupKey,
  aLabel: string,
  bLabel: string
): Comparison {
  const a = { label: aLabel, ...summarize(records.filter((r) => r[key] === aLabel)) };
  const b = { label: bLabel, ...summarize(records.filter((r) => r[key] === bLabel)) };
  return { a, b, ...diffs(a, b) };
}

/**
 * Compares two groups within each value of another dimension
 * (e.g. JSS 1 vs JSS 2 for each subject). A value present on only one side
 * gets an empty summary on the other side and a null difference.
 */
export function compareBreakdown(
  records: AcademicRecord[],
  key: GroupKey,
  aLabel: string,
  bLabel: string,
  by: GroupKey
): BreakdownRow[] {
  const aRecords = records.filter((r) => r[key] === aLabel);
  const bRecords = records.filter((r) => r[key] === bLabel);

  const labels = [...new Set([...aRecords, ...bRecords].map((r) => r[by]))].sort(
    compareLabels(by)
  );

  return labels.map((label) => {
    const a = summarize(aRecords.filter((r) => r[by] === label));
    const b = summarize(bRecords.filter((r) => r[by] === label));
    return { label, a, b, ...diffs(a, b) };
  });
}
