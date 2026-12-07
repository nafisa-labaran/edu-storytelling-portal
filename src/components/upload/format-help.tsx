"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { REQUIRED_COLUMNS } from "@/lib/csv/rules";
import { recordsToCsv } from "@/lib/csv/serialize";
import { SAMPLE_RECORDS } from "@/lib/data/sample";
import { downloadText } from "@/lib/download";

const COLUMN_HELP: Record<string, string> = {
  student_id: "Student code, e.g. ST001. Avoid names.",
  class: "e.g. JSS 1",
  subject: "e.g. Mathematics",
  term: "First Term, Second Term or Third Term",
  score: "Number, 0 up to max_score",
  max_score: "Number greater than 0, e.g. 100",
};

export function FormatHelp() {
  const download = (filename: string, rows: typeof SAMPLE_RECORDS) =>
    downloadText(filename, recordsToCsv(rows), "text/csv;charset=utf-8");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">File format</CardTitle>
        <CardDescription>
          One row per student, subject and term. Column names are not
          case-sensitive and can be in any order.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-1 text-sm">
          {REQUIRED_COLUMNS.map((column) => (
            <li key={column} className="flex flex-wrap gap-x-2">
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{column}</code>
              <span className="text-muted-foreground">{COLUMN_HELP[column]}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => download("results-template.csv", SAMPLE_RECORDS.slice(0, 3))}
          >
            <Download /> Template (3 rows)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => download("sample-results.csv", SAMPLE_RECORDS)}
          >
            <Download /> Sample data ({SAMPLE_RECORDS.length} rows)
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
