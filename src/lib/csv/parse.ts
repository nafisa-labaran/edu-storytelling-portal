import Papa from "papaparse";
import { z } from "zod";
import { TERM_ORDER } from "@/lib/constants";
import type { AcademicRecord } from "@/lib/types";
import {
  CSV_COLUMNS,
  MAX_ROWS,
  normalizeHeader,
  REQUIRED_COLUMNS,
  type ValidationIssue,
} from "./rules";

export type CsvParseResult = {
  /** Valid records, with exact duplicates removed. */
  records: AcademicRecord[];
  issues: ValidationIssue[];
  /** Non-blank data rows found in the file (excluding the header). */
  dataRowCount: number;
};

const requiredText = (column: string) =>
  z.string().trim().min(1, `${column} is empty.`);

const requiredNumber = (column: string) =>
  requiredText(column)
    .refine((v) => v === "" || Number.isFinite(Number(v)), `${column} is not a number.`)
    .transform(Number);

const rowSchema = z.object({
  studentId: requiredText(CSV_COLUMNS.studentId),
  class: requiredText(CSV_COLUMNS.class),
  subject: requiredText(CSV_COLUMNS.subject),
  term: requiredText(CSV_COLUMNS.term),
  score: requiredNumber(CSV_COLUMNS.score),
  maxScore: requiredNumber(CSV_COLUMNS.maxScore),
});

/**
 * Range checks across fields. Run only on rows that passed the schema:
 * Zod 4 still runs object refinements after a field fails, which would
 * report an empty max_score twice.
 */
function rangeIssues(row: AcademicRecord): { column: string; message: string }[] {
  const issues: { column: string; message: string }[] = [];
  if (row.maxScore <= 0) {
    issues.push({
      column: CSV_COLUMNS.maxScore,
      message: `${CSV_COLUMNS.maxScore} must be greater than 0.`,
    });
  }
  if (row.score < 0) {
    issues.push({ column: CSV_COLUMNS.score, message: `${CSV_COLUMNS.score} cannot be negative.` });
  } else if (row.maxScore > 0 && row.score > row.maxScore) {
    issues.push({
      column: CSV_COLUMNS.score,
      message: `${CSV_COLUMNS.score} (${row.score}) is greater than ${CSV_COLUMNS.maxScore} (${row.maxScore}).`,
    });
  }
  return issues;
}

const fail = (message: string, dataRowCount = 0): CsvParseResult => ({
  records: [],
  issues: [{ severity: "error", message }],
  dataRowCount,
});

const isBlank = (cells: string[]) => cells.every((c) => c.trim() === "");

/**
 * Parses and validates CSV text into AcademicRecords.
 * Pure: no browser APIs, so it is unit tested directly.
 * The file may be loaded only if the result has no "error" issues.
 */
export function parseAcademicCsv(text: string): CsvParseResult {
  const parsed = Papa.parse<string[]>(text, { header: false, skipEmptyLines: false });

  if (parsed.errors.some((e) => e.type === "Quotes")) {
    return fail(
      "The file has a quoted value that is never closed. Check for a stray double quote (\")."
    );
  }

  const rows = parsed.data;
  if (rows.length === 0 || isBlank(rows[0])) {
    return fail("The file is empty or has no header row.");
  }

  // --- Header checks -------------------------------------------------------
  const headers = rows[0].map(normalizeHeader);
  const issues: ValidationIssue[] = [];

  const seen = new Set<string>();
  for (const h of headers) {
    if (h !== "" && seen.has(h)) {
      issues.push({ severity: "error", column: h, message: `Column "${h}" appears more than once.` });
    }
    seen.add(h);
  }

  const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
  for (const column of missing) {
    issues.push({ severity: "error", column, message: `Required column "${column}" is missing.` });
  }

  const extra = headers.filter((h) => h !== "" && !REQUIRED_COLUMNS.includes(h));
  if (extra.length > 0) {
    issues.push({
      severity: "warning",
      message: `Extra columns will be ignored: ${[...new Set(extra)].join(", ")}.`,
    });
  }

  // Data rows keep their line number in the file (header is line 1).
  const dataRows = rows
    .slice(1)
    .map((cells, i) => ({ cells, line: i + 2 }))
    .filter((r) => !isBlank(r.cells));

  if (issues.some((i) => i.severity === "error")) {
    return { records: [], issues, dataRowCount: dataRows.length };
  }
  if (dataRows.length === 0) {
    return fail("The file has a header row but no data rows.");
  }
  if (dataRows.length > MAX_ROWS) {
    return fail(
      `The file has ${dataRows.length.toLocaleString("en")} data rows. The limit is ${MAX_ROWS.toLocaleString("en")}.`,
      dataRows.length
    );
  }

  // --- Row checks ----------------------------------------------------------
  const columnIndex = Object.fromEntries(
    Object.entries(CSV_COLUMNS).map(([field, column]) => [field, headers.indexOf(column)])
  ) as Record<keyof AcademicRecord, number>;

  const records: AcademicRecord[] = [];
  const firstLineByKey = new Map<string, { line: number; record: AcademicRecord }>();
  const unknownTerms = new Set<string>();

  for (const { cells, line } of dataRows) {
    if (cells.length > headers.length) {
      issues.push({
        severity: "warning",
        line,
        message: "This row has more values than there are columns. The extra values are ignored.",
      });
    }

    const raw = Object.fromEntries(
      Object.entries(columnIndex).map(([field, index]) => [field, cells[index] ?? ""])
    );
    const result = rowSchema.safeParse(raw);

    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof AcademicRecord | undefined;
        issues.push({
          severity: "error",
          line,
          column: field ? CSV_COLUMNS[field] : undefined,
          message: issue.message,
        });
      }
      continue;
    }

    const record = result.data;
    const ranges = rangeIssues(record);
    if (ranges.length > 0) {
      for (const r of ranges) issues.push({ severity: "error", line, ...r });
      continue;
    }

    const key = [record.studentId, record.subject, record.term].join("\u0000");
    const earlier = firstLineByKey.get(key);

    if (earlier) {
      const same =
        earlier.record.class === record.class &&
        earlier.record.score === record.score &&
        earlier.record.maxScore === record.maxScore;
      issues.push(
        same
          ? {
              severity: "warning",
              line,
              message: `Duplicate of line ${earlier.line}. This copy is ignored.`,
            }
          : {
              severity: "error",
              line,
              message: `Student ${record.studentId} already has a different ${record.subject} result for ${record.term} on line ${earlier.line}.`,
            }
      );
      continue;
    }

    firstLineByKey.set(key, { line, record });
    if (!(TERM_ORDER as readonly string[]).includes(record.term)) {
      unknownTerms.add(record.term);
    }
    records.push(record);
  }

  for (const term of unknownTerms) {
    issues.push({
      severity: "warning",
      column: CSV_COLUMNS.term,
      message: `Term "${term}" is not one of ${TERM_ORDER.join(", ")}. It will be sorted after them.`,
    });
  }

  return { records, issues, dataRowCount: dataRows.length };
}

export function hasErrors(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === "error");
}
