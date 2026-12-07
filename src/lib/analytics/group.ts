import { TERM_ORDER } from "@/lib/constants";
import type { AcademicRecord } from "@/lib/types";
import { summarize, type Summary } from "./metrics";

export type GroupKey = "class" | "subject" | "term";
export type GroupSummary = Summary & { label: string };
export type TrendPoint = GroupSummary & {
  /** Change in average vs the previous term, in percentage points. */
  averageChange: number | null;
  /** Change in pass rate vs the previous term, in percentage points. */
  passRateChange: number | null;
};

// Known terms sort chronologically; unknown terms go last.
function termRank(label: string): number {
  const index = (TERM_ORDER as readonly string[]).indexOf(label);
  return index === -1 ? TERM_ORDER.length : index;
}

/**
 * Sort comparator for group labels: terms chronologically,
 * everything else alphabetically with numbers in natural order (JSS 2 < JSS 10).
 */
export function compareLabels(key: GroupKey): (a: string, b: string) => number {
  return key === "term"
    ? (a, b) => termRank(a) - termRank(b) || a.localeCompare(b)
    : (a, b) => a.localeCompare(b, undefined, { numeric: true });
}

export function summarizeBy(
  records: AcademicRecord[],
  key: GroupKey
): GroupSummary[] {
  const groups = new Map<string, AcademicRecord[]>();
  for (const record of records) {
    const label = record[key];
    const existing = groups.get(label);
    if (existing) existing.push(record);
    else groups.set(label, [record]);
  }

  const result: GroupSummary[] = [...groups].map(([label, items]) => ({
    label,
    ...summarize(items),
  }));

  const byLabel = compareLabels(key);
  return result.sort((a, b) => byLabel(a.label, b.label));
}

/** Difference in percentage points (a − b), or null if either side has no data. */
export function difference(a: number | null, b: number | null): number | null {
  return a === null || b === null ? null : a - b;
}

export function termTrend(records: AcademicRecord[]): TrendPoint[] {
  const terms = summarizeBy(records, "term");
  return terms.map((term, i) => {
    const previous = i > 0 ? terms[i - 1] : null;
    return {
      ...term,
      averageChange: difference(term.average, previous?.average ?? null),
      passRateChange: difference(term.passRate, previous?.passRate ?? null),
    };
  });
}