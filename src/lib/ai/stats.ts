import { z } from "zod";
import type { Filters } from "@/lib/analytics/filters";
import { summarizeBy, termTrend } from "@/lib/analytics/group";
import { summarize, type Summary } from "@/lib/analytics/metrics";
import { describeFilters } from "@/lib/pdf/report-data";
import type { AcademicRecord } from "@/lib/types";

/**
 * The ONLY data sent to the AI: aggregate figures for the current filters.
 * No student IDs, no individual scores. The server re-validates this shape
 * with a strict schema, so extra fields (such as raw records) are rejected.
 */

const round = (value: number | null) =>
  value === null ? null : Math.round(value * 10) / 10;

const pct = z.number().min(0).max(100).nullable();
const change = z.number().min(-100).max(100).nullable();
const label = z.string().trim().min(1).max(60);

const groupSchema = z.strictObject({
  label,
  results: z.number().int().min(0),
  students: z.number().int().min(0),
  average: pct,
  passRate: pct,
  smallSample: z.boolean(),
});

const termSchema = groupSchema.extend({
  averageChange: change,
  passRateChange: change,
});

export const narrativeStatsSchema = z.strictObject({
  scope: z.string().max(300),
  passMark: z.number(),
  overall: groupSchema,
  bySubject: z.array(groupSchema).max(50),
  byClass: z.array(groupSchema).max(50),
  byTerm: z.array(termSchema).max(12),
});

export type NarrativeStats = z.infer<typeof narrativeStatsSchema>;
type GroupStats = z.infer<typeof groupSchema>;

function toGroupStats(label: string, s: Summary): GroupStats {
  return {
    label,
    results: s.n,
    students: s.students,
    average: round(s.average),
    passRate: round(s.passRate),
    smallSample: s.smallSample,
  };
}

/** `records` should already be filtered; `filters` describes the scope. */
export function buildNarrativeStats(
  records: AcademicRecord[],
  filters: Filters,
  passMark: number
): NarrativeStats {
  return {
    scope: describeFilters(filters),
    passMark,
    overall: toGroupStats("All selected results", summarize(records)),
    bySubject: summarizeBy(records, "subject").map((g) => toGroupStats(g.label, g)),
    byClass: summarizeBy(records, "class").map((g) => toGroupStats(g.label, g)),
    byTerm: termTrend(records).map((t) => ({
      ...toGroupStats(t.label, t),
      averageChange: round(t.averageChange),
      passRateChange: round(t.passRateChange),
    })),
  };
}
