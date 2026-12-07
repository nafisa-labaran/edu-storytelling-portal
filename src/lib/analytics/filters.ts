import { TERM_ORDER } from "@/lib/constants";
import type { AcademicRecord } from "@/lib/types";

export type Filters = {
  class: string | null;
  subject: string | null;
  term: string | null;
};

export const NO_FILTERS: Filters = { class: null, subject: null, term: null };

export function applyFilters(
  records: AcademicRecord[],
  filters: Filters
): AcademicRecord[] {
  return records.filter(
    (r) =>
      (filters.class === null || r.class === filters.class) &&
      (filters.subject === null || r.subject === filters.subject) &&
      (filters.term === null || r.term === filters.term)
  );
}

export type FilterOptions = {
  classes: string[];
  subjects: string[];
  terms: string[];
};

export function getFilterOptions(records: AcademicRecord[]): FilterOptions {
  const unique = (values: string[]) => [...new Set(values)];
  const termRank = (t: string) => {
    const i = (TERM_ORDER as readonly string[]).indexOf(t);
    return i === -1 ? TERM_ORDER.length : i;
  };

  return {
    classes: unique(records.map((r) => r.class)).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    ),
    subjects: unique(records.map((r) => r.subject)).sort((a, b) =>
      a.localeCompare(b)
    ),
    terms: unique(records.map((r) => r.term)).sort(
      (a, b) => termRank(a) - termRank(b) || a.localeCompare(b)
    ),
  };
}