import { PASS_MARK, SMALL_SAMPLE_THRESHOLD } from "@/lib/constants";
import type { AcademicRecord } from "@/lib/types";

export type Summary = {
  /** Number of results (records). */
  n: number;
  /** Number of distinct students. */
  students: number;
  /** Mean percentage, or null if there are no records. */
  average: number | null;
  /** % of results at or above the pass mark, or null if no records. */
  passRate: number | null;
  /** True when n is too small to draw reliable conclusions. */
  smallSample: boolean;
};

export function toPercentage(record: AcademicRecord): number {
  return (record.score / record.maxScore) * 100;
}

export function summarize(records: AcademicRecord[]): Summary {
  const n = records.length;
  if (n === 0) {
    return { n: 0, students: 0, average: null, passRate: null, smallSample: true };
  }

  const percentages = records.map(toPercentage);
  const total = percentages.reduce((sum, p) => sum + p, 0);
  const passes = percentages.filter((p) => p >= PASS_MARK).length;

  return {
    n,
    students: new Set(records.map((r) => r.studentId)).size,
    average: total / n,
    passRate: (passes / n) * 100,
    smallSample: n < SMALL_SAMPLE_THRESHOLD,
  };
}