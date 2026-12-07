"use client";

import { useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { EmptyState } from "@/components/layout/empty-state";
import { useDataset } from "@/context/DatasetContext";
import { recordsToCsv } from "@/lib/csv/serialize";
import { downloadText } from "@/lib/download";
import { exportFileName } from "@/lib/filename";
import { buildReportData, describeFilters } from "@/lib/pdf/report-data";

export function ExportView() {
  const { filteredRecords, filters, sourceName, acceptedNarrative } = useDataset();
  // Only include a narrative that was accepted for exactly these filters.
  const narrative =
    acceptedNarrative?.scope === describeFilters(filters) ? acceptedNarrative.text : null;
  const [pdfState, setPdfState] = useState<"idle" | "working" | "failed">("idle");
  const isEmpty = filteredRecords.length === 0;

  const downloadCsv = () => {
    const csv = recordsToCsv(filteredRecords, { escapeFormulae: true });
    downloadText(exportFileName("results", filters, new Date(), "csv"), csv, "text/csv;charset=utf-8");
  };

  const downloadPdf = async () => {
    setPdfState("working");
    try {
      // Loaded on demand so jsPDF is not part of every page's bundle.
      const { createReportPdf } = await import("@/lib/pdf/report");
      const now = new Date();
      const doc = createReportPdf(
        buildReportData(filteredRecords, filters, sourceName, now, narrative)
      );
      doc.save(exportFileName("report", filters, now, "pdf"));
      setPdfState("idle");
    } catch {
      setPdfState("failed");
    }
  };

  return (
    <>
      <FilterBar />
      <p className="mb-6 text-sm text-muted-foreground">
        Data: {sourceName}.{" "}
        <span className="font-medium text-foreground">
          {filteredRecords.length} results
        </span>{" "}
        match the current filters. The filters are shared with the dashboard.
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="size-4" aria-hidden /> Results (CSV)
            </CardTitle>
            <CardDescription>
              Every result that matches the filters, one row per student, subject
              and term. Same columns as the upload format, so the file can be
              opened in a spreadsheet or uploaded again.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button onClick={downloadCsv} disabled={isEmpty}>
              Download CSV
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="size-4" aria-hidden /> Summary report (PDF)
            </CardTitle>
            <CardDescription>
              Key figures, tables by subject and class with simple bars, the
              term-by-term trend, small-sample marks, and how to read the
              figures. Charts from the dashboard are not included.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">
              {narrative ? (
                "Includes your accepted narrative for these filters."
              ) : (
                <span className="text-muted-foreground">
                  No accepted narrative for these filters.{" "}
                  <Link href="/narratives" className="underline">
                    Write one
                  </Link>{" "}
                  to include it.
                </span>
              )}
            </p>
            {pdfState === "failed" && (
              <p className="text-sm text-destructive" role="alert">
                The report could not be created. Please try again.
              </p>
            )}
          </CardContent>
          <CardFooter>
            <Button onClick={downloadPdf} disabled={isEmpty || pdfState === "working"}>
              {pdfState === "working" ? "Creating PDF…" : "Download PDF"}
            </Button>
          </CardFooter>
        </Card>
      </div>

      {isEmpty && (
        <div className="mt-4 rounded-lg border bg-card p-6">
          <EmptyState message="No results match the current filters, so there is nothing to export. Clear or change the filters." />
        </div>
      )}

      <p className="mt-6 text-xs text-muted-foreground">
        Files are created in your browser; nothing is uploaded. In the CSV, text
        starting with =, +, - or @ is prefixed with &apos; so spreadsheet apps do
        not treat it as a formula.
      </p>
    </>
  );
}
