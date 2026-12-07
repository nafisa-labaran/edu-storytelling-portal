import { jsPDF } from "jspdf";
import type { GroupSummary } from "@/lib/analytics/group";
import { PASS_MARK, SMALL_SAMPLE_THRESHOLD } from "@/lib/constants";
import { formatPercent, formatPoints } from "@/lib/format";
import type { ReportData } from "./report-data";

// A4 portrait, millimetres.
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 15;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const ROW_HEIGHT = 7;
const BAR_COLOR: [number, number, number] = [46, 63, 163]; // brand indigo, --chart-1 #2e3fa3
const GRID_COLOR = 220;

/**
 * jsPDF's built-in fonts only cover Latin-1. Characters outside it (such as
 * the minus sign and em dash used on screen) would print as garbage, so map
 * the ones we use to ASCII and replace anything else with "?".
 */
export function pdfSafe(text: string): string {
  return text
    .replace(/[−–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x00-\xFF]/g, "?");
}

type Column = { header: string; width: number; align?: "left" | "right" };
type Cell = string | { bar: number | null }; // bar: percentage 0-100

class ReportWriter {
  readonly doc = new jsPDF({ unit: "mm", format: "a4" });
  y = MARGIN;

  ensureSpace(height: number): boolean {
    if (this.y + height <= PAGE_HEIGHT - MARGIN - 8) return false;
    this.doc.addPage();
    this.y = MARGIN;
    return true;
  }

  text(value: string, x: number, y: number, align: "left" | "right" = "left") {
    this.doc.text(pdfSafe(value), x, y, { align });
  }

  heading(value: string) {
    this.ensureSpace(16);
    this.y += 4;
    this.doc.setFont("helvetica", "bold").setFontSize(12);
    this.text(value, MARGIN, this.y);
    this.y += 6;
  }

  paragraph(value: string, size = 9) {
    this.doc.setFont("helvetica", "normal").setFontSize(size);
    const lines: string[] = this.doc.splitTextToSize(pdfSafe(value), CONTENT_WIDTH);
    for (const line of lines) {
      this.ensureSpace(5);
      this.doc.text(line, MARGIN, this.y);
      this.y += size * 0.5;
    }
  }

  table(columns: Column[], rows: Cell[][]) {
    const drawHeader = () => {
      this.doc.setFont("helvetica", "bold").setFontSize(9);
      let x = MARGIN;
      for (const col of columns) {
        const tx = col.align === "right" ? x + col.width - 2 : x + 2;
        this.text(col.header, tx, this.y + 5, col.align);
        x += col.width;
      }
      this.doc.setDrawColor(GRID_COLOR).line(MARGIN, this.y + ROW_HEIGHT, MARGIN + CONTENT_WIDTH, this.y + ROW_HEIGHT);
      this.y += ROW_HEIGHT;
    };

    this.ensureSpace(ROW_HEIGHT * 2);
    drawHeader();
    this.doc.setFont("helvetica", "normal");

    for (const row of rows) {
      if (this.ensureSpace(ROW_HEIGHT)) {
        drawHeader();
        this.doc.setFont("helvetica", "normal");
      }
      let x = MARGIN;
      row.forEach((cell, i) => {
        const col = columns[i];
        if (typeof cell === "string") {
          const tx = col.align === "right" ? x + col.width - 2 : x + 2;
          this.text(cell, tx, this.y + 5, col.align);
        } else if (cell.bar !== null) {
          const width = Math.max(0, Math.min(100, cell.bar)) / 100 * (col.width - 4);
          this.doc.setFillColor(...BAR_COLOR).rect(x + 2, this.y + 1.8, width, 3.4, "F");
        }
        x += col.width;
      });
      this.doc.setDrawColor(GRID_COLOR).line(MARGIN, this.y + ROW_HEIGHT, MARGIN + CONTENT_WIDTH, this.y + ROW_HEIGHT);
      this.y += ROW_HEIGHT;
    }
  }

  kpis(items: { label: string; value: string }[]) {
    const gap = 4;
    const width = (CONTENT_WIDTH - gap * (items.length - 1)) / items.length;
    this.ensureSpace(22);
    items.forEach((item, i) => {
      const x = MARGIN + i * (width + gap);
      this.doc.setDrawColor(GRID_COLOR).roundedRect(x, this.y, width, 18, 2, 2, "S");
      this.doc.setFont("helvetica", "normal").setFontSize(8);
      this.text(item.label, x + 3, this.y + 6);
      this.doc.setFont("helvetica", "bold").setFontSize(14);
      this.text(item.value, x + 3, this.y + 14);
    });
    this.y += 22;
  }

  footers() {
    const pages = this.doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      this.doc.setPage(p);
      this.doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120);
      this.text("Education Data Storytelling Portal", MARGIN, PAGE_HEIGHT - 8);
      this.text(`Page ${p} of ${pages}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 8, "right");
      this.doc.setTextColor(0);
    }
  }
}

const flag = (g: { smallSample: boolean }) => (g.smallSample ? "*" : "");

function groupTable(writer: ReportWriter, label: string, groups: GroupSummary[]) {
  writer.table(
    [
      { header: label, width: 45 },
      { header: "Results", width: 20, align: "right" },
      { header: "Average", width: 22, align: "right" },
      { header: "Pass rate", width: 22, align: "right" },
      { header: "Average (0-100%)", width: 66 },
      { header: "", width: 5 },
    ],
    groups.map((g) => [
      g.label,
      String(g.n),
      formatPercent(g.average),
      formatPercent(g.passRate),
      { bar: g.average },
      flag(g),
    ])
  );
}

/** Builds the summary report. Runs in the browser or in Node (tests). */
export function createReportPdf(data: ReportData): jsPDF {
  const w = new ReportWriter();
  const { overall } = data;

  w.doc.setFont("helvetica", "bold").setFontSize(18);
  w.text("Performance summary", MARGIN, w.y + 4);
  w.y += 12;
  w.paragraph(`Data: ${data.sourceName}`);
  w.paragraph(`Filters: ${data.filterSummary}`);
  w.paragraph(
    `Generated: ${data.generatedAt.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })}`
  );
  w.y += 4;

  if (overall.n === 0) {
    w.paragraph("No results match the selected filters.", 11);
    w.footers();
    return w.doc;
  }

  w.kpis([
    { label: "Students", value: String(overall.students) },
    { label: "Average score", value: formatPercent(overall.average) },
    { label: "Pass rate", value: formatPercent(overall.passRate) },
    { label: "Results", value: String(overall.n) },
  ]);

  if (data.narrative) {
    w.heading("Narrative");
    w.doc.setFont("helvetica", "italic").setFontSize(8).setTextColor(90);
    w.text("AI-assisted draft based on the figures below; reviewed, edited and accepted by the user.", MARGIN, w.y);
    w.doc.setTextColor(0);
    w.y += 5;
    // Blank lines separate paragraphs; single line breaks (list items) are kept.
    for (const block of data.narrative.split(/\n\s*\n/)) {
      for (const line of block.split("\n")) w.paragraph(line);
      w.y += 2;
    }
  }

  w.heading("By subject");
  groupTable(w, "Subject", data.bySubject);

  w.heading("By class");
  groupTable(w, "Class", data.byClass);

  w.heading("Trend by term");
  w.table(
    [
      { header: "Term", width: 45 },
      { header: "Results", width: 20, align: "right" },
      { header: "Average", width: 25, align: "right" },
      { header: "Change", width: 25, align: "right" },
      { header: "Pass rate", width: 25, align: "right" },
      { header: "Change", width: 25, align: "right" },
      { header: "", width: 15 },
    ],
    data.byTerm.map((t) => [
      t.label,
      String(t.n),
      formatPercent(t.average),
      formatPoints(t.averageChange),
      formatPercent(t.passRate),
      formatPoints(t.passRateChange),
      flag(t),
    ])
  );

  w.heading("How to read this report");
  w.paragraph(
    `Scores are converted to percentages (score / max score). Average score is the mean of those percentages. ` +
      `Pass rate is the share of results at or above ${PASS_MARK}%; it counts results, not students. ` +
      `"Change" is the difference from the previous term in percentage points (pp). ` +
      `* marks a small sample: fewer than ${SMALL_SAMPLE_THRESHOLD} results, so treat it with caution. ` +
      `These figures describe the data; they do not by themselves explain the causes of differences.`
  );

  w.footers();
  return w.doc;
}
