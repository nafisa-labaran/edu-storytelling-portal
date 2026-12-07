import type { Filters } from "@/lib/analytics/filters";
import { summarizeBy, termTrend, type GroupSummary, type TrendPoint } from "@/lib/analytics/group";
import { summarize, type Summary } from "@/lib/analytics/metrics";
import type { AcademicRecord } from "@/lib/types";

/** Everything the PDF report shows, computed up front so it can be tested. */
export type ReportData = {
  sourceName: string;
  /** e.g. "Class: JSS 1 | Subject: All | Term: All" */
  filterSummary: string;
  generatedAt: Date;
  overall: Summary;
  bySubject: GroupSummary[];
  byClass: GroupSummary[];
  byTerm: TrendPoint[];
  /** User-accepted narrative for exactly these filters, if any. */
  narrative: string | null;
};

export function describeFilters(filters: Filters): string {
  return [
    `Class: ${filters.class ?? "All"}`,
    `Subject: ${filters.subject ?? "All"}`,
    `Term: ${filters.term ?? "All"}`,
  ].join(" | ");
}

/** `records` should already be filtered; `filters` only labels the report. */
export function buildReportData(
  records: AcademicRecord[],
  filters: Filters,
  sourceName: string,
  generatedAt: Date = new Date(),
  narrative: string | null = null
): ReportData {
  return {
    sourceName,
    filterSummary: describeFilters(filters),
    generatedAt,
    overall: summarize(records),
    bySubject: summarizeBy(records, "subject"),
    byClass: summarizeBy(records, "class"),
    byTerm: termTrend(records),
    narrative,
  };
}
