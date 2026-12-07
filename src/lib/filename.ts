import type { Filters } from "@/lib/analytics/filters";

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Builds a descriptive download name, e.g.
 * "results-jss-1-mathematics-2026-12-07.csv" or "report-all-2026-12-07.pdf".
 */
export function exportFileName(
  base: string,
  filters: Filters,
  date: Date,
  extension: string
): string {
  const parts = [filters.class, filters.subject, filters.term]
    .filter((v): v is string => v !== null)
    .map(slug)
    .filter(Boolean);
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${[base, ...(parts.length ? parts : ["all"]), day].join("-")}.${extension}`;
}
