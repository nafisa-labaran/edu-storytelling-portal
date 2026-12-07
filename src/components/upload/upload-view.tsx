"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useDataset } from "@/context/DatasetContext";
import { checkFile } from "@/lib/csv/file";
import { hasErrors, parseAcademicCsv, type CsvParseResult } from "@/lib/csv/parse";
import { DataPreview } from "./data-preview";
import { FilePicker } from "./file-picker";
import { FormatHelp } from "./format-help";
import { ValidationReport } from "./validation-report";

type Checked = CsvParseResult & { fileName: string };

export function UploadView() {
  const { sourceName, isSample, setDataset, resetToSample } = useDataset();
  const [checked, setChecked] = useState<Checked | null>(null);
  const [reading, setReading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const handleFile = async (file: File) => {
    setLoaded(false);
    const fileIssues = checkFile(file);
    if (fileIssues.length > 0) {
      setChecked({ fileName: file.name, records: [], issues: fileIssues, dataRowCount: 0 });
      return;
    }

    setReading(true);
    try {
      const text = await file.text();
      setChecked({ fileName: file.name, ...parseAcademicCsv(text) });
    } catch {
      setChecked({
        fileName: file.name,
        records: [],
        dataRowCount: 0,
        issues: [{ severity: "error", message: "The file could not be read." }],
      });
    } finally {
      setReading(false);
    }
  };

  const canLoad =
    checked !== null && !hasErrors(checked.issues) && checked.records.length > 0;

  const load = () => {
    if (!checked || !canLoad) return;
    setDataset({ records: checked.records, sourceName: `Uploaded file: ${checked.fileName}` });
    setLoaded(true);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>
            <span className="text-muted-foreground">Currently using: </span>
            <span className="font-medium">{sourceName}</span>
          </span>
          {!isSample && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetToSample();
                setLoaded(false);
              }}
            >
              Switch back to sample data
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <FilePicker disabled={reading} onFile={handleFile} />
        <FormatHelp />
      </div>

      <p className="text-xs text-muted-foreground">
        The file is read and checked in your browser. It is not sent to a server
        and is not saved: refreshing the page returns to the sample data.
      </p>

      {reading && <p className="text-sm text-muted-foreground">Checking file…</p>}

      {checked && !reading && (
        <section className="space-y-4" aria-live="polite">
          <h2 className="text-lg font-semibold">
            {checked.fileName}
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {checked.dataRowCount} data rows
            </span>
          </h2>

          {checked.issues.length > 0 && <ValidationReport issues={checked.issues} />}

          {canLoad && (
            <>
              <DataPreview records={checked.records} />
              {loaded ? (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4 text-sm">
                  <CheckCircle2 className="size-5 text-chart-3" aria-hidden />
                  <span>
                    Loaded {checked.records.length} results. All pages now use this file.
                  </span>
                  <Button asChild size="sm">
                    <Link href="/">Go to dashboard</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/compare">Compare groups</Link>
                  </Button>
                </div>
              ) : (
                <Button onClick={load}>
                  Load {checked.records.length} results
                </Button>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
