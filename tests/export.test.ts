import { describe, expect, it } from "vitest";
import { applyFilters, NO_FILTERS } from "@/lib/analytics/filters";
import { parseAcademicCsv } from "@/lib/csv/parse";
import { recordsToCsv } from "@/lib/csv/serialize";
import { SAMPLE_RECORDS } from "@/lib/data/sample";
import { exportFileName } from "@/lib/filename";
import { buildReportData, describeFilters } from "@/lib/pdf/report-data";
import { createReportPdf, pdfSafe } from "@/lib/pdf/report";
import type { AcademicRecord } from "@/lib/types";

const DATE = new Date(2026, 11, 7, 10, 30); // 7 Dec 2026, local time

describe("recordsToCsv for export", () => {
  it("escapes text that a spreadsheet would run as a formula", () => {
    const risky: AcademicRecord = {
      studentId: "=HYPERLINK(\"x\")",
      class: "+JSS 1",
      subject: "@Maths",
      term: "First Term",
      score: 50,
      maxScore: 100,
    };
    const line = recordsToCsv([risky], { escapeFormulae: true }).split(/\r?\n/)[1];
    expect(line).toContain(`"'=HYPERLINK(""x"")"`);
    expect(line).toContain(`'+JSS 1`);
    expect(line).toContain(`'@Maths`);
    expect(line.endsWith(",50,100")).toBe(true); // numbers untouched
  });

  it("leaves normal data unchanged, so exported files can be uploaded again", () => {
    const text = recordsToCsv(SAMPLE_RECORDS, { escapeFormulae: true });
    expect(parseAcademicCsv(text).records).toEqual(SAMPLE_RECORDS);
  });
});

describe("exportFileName", () => {
  it("uses 'all' when no filters are set", () => {
    expect(exportFileName("results", NO_FILTERS, DATE, "csv")).toBe("results-all-2026-12-07.csv");
  });

  it("includes filter values as slugs", () => {
    const name = exportFileName(
      "report",
      { class: "JSS 1", subject: "Basic Science", term: null },
      DATE,
      "pdf"
    );
    expect(name).toBe("report-jss-1-basic-science-2026-12-07.pdf");
  });
});

describe("buildReportData", () => {
  it("summarises the given records and labels the filters", () => {
    const filters = { ...NO_FILTERS, class: "JSS 2" };
    const records = applyFilters(SAMPLE_RECORDS, filters);
    const data = buildReportData(records, filters, "Sample", DATE);

    expect(data.filterSummary).toBe("Class: JSS 2 | Subject: All | Term: All");
    expect(data.overall.n).toBe(120); // 10 students x 4 subjects x 3 terms
    expect(data.byClass.map((g) => g.label)).toEqual(["JSS 2"]);
    expect(data.bySubject).toHaveLength(4);
    expect(data.byTerm.map((t) => t.label)).toEqual(["First Term", "Second Term", "Third Term"]);
  });

  it("describes no filters as All", () => {
    expect(describeFilters(NO_FILTERS)).toBe("Class: All | Subject: All | Term: All");
  });
});

describe("pdfSafe", () => {
  it("maps typographic characters to ASCII", () => {
    expect(pdfSafe("A − B — “x” ‘y’")).toBe(`A - B - "x" 'y'`);
  });

  it("keeps Latin-1 letters and replaces anything outside it", () => {
    expect(pdfSafe("Adéọlá")).toBe("Adé?lá");
  });
});

describe("createReportPdf", () => {
  const pdfText = (records: AcademicRecord[]) =>
    createReportPdf(buildReportData(records, NO_FILTERS, "Sample dataset", DATE)).output();

  it("produces a PDF containing the summary sections", () => {
    const text = pdfText(SAMPLE_RECORDS);
    expect(text.startsWith("%PDF-")).toBe(true);
    for (const expected of ["Performance summary", "By subject", "By class", "Trend by term", "Basic Science", "JSS 2"]) {
      expect(text).toContain(expected);
    }
  });

  it("writes all text as single-byte strings (no garbled UTF-16 text)", () => {
    // jsPDF falls back to UTF-16 strings, shown as "(\0A\0..." in the file,
    // when given characters its standard fonts cannot encode.
    expect(pdfText(SAMPLE_RECORDS)).not.toMatch(/\(\u0000/);
  });

  it("handles an empty selection", () => {
    expect(pdfText([])).toContain("No results match the selected filters.");
  });
});
