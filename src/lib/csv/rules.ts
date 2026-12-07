import type { AcademicRecord } from "@/lib/types";

/** Largest file accepted for upload: 2 MB. */
export const MAX_FILE_BYTES = 2 * 1024 * 1024;

/** Most data rows (excluding the header) accepted in one file. */
export const MAX_ROWS = 5000;

/** CSV column name for each AcademicRecord field, in file order. */
export const CSV_COLUMNS = {
  studentId: "student_id",
  class: "class",
  subject: "subject",
  term: "term",
  score: "score",
  maxScore: "max_score",
} as const satisfies Record<keyof AcademicRecord, string>;

export const REQUIRED_COLUMNS: string[] = Object.values(CSV_COLUMNS);

/**
 * Header names are matched loosely: case, surrounding spaces, and
 * spaces or hyphens between words are ignored ("Student ID" -> "student_id").
 */
export function normalizeHeader(header: string): string {
  return header
    .replace(/^﻿/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export type Severity = "error" | "warning";

export type ValidationIssue = {
  severity: Severity;
  message: string;
  /** Line in the file (line 1 is the header). Absent for file-level issues. */
  line?: number;
  /** CSV column the issue is about, if any. */
  column?: string;
};
