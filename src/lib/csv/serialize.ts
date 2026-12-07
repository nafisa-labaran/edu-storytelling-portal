import Papa from "papaparse";
import type { AcademicRecord } from "@/lib/types";
import { CSV_COLUMNS } from "./rules";

type CsvOptions = {
  /**
   * Prefix text values starting with = + - @ (tab, CR) with a quote so
   * spreadsheet apps do not run them as formulas (CSV injection).
   * Numbers are never changed.
   */
  escapeFormulae?: boolean;
};

/** Converts records to CSV text in the same format the upload accepts. */
export function recordsToCsv(
  records: AcademicRecord[],
  { escapeFormulae = false }: CsvOptions = {}
): string {
  const fields = Object.keys(CSV_COLUMNS) as (keyof AcademicRecord)[];
  return Papa.unparse(
    {
      fields: fields.map((f) => CSV_COLUMNS[f]),
      data: records.map((r) => fields.map((f) => r[f])),
    },
    { escapeFormulae }
  );
}
