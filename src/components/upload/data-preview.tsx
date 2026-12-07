import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getFilterOptions } from "@/lib/analytics/filters";
import { summarize } from "@/lib/analytics/metrics";
import { CSV_COLUMNS } from "@/lib/csv/rules";
import type { AcademicRecord } from "@/lib/types";

const PREVIEW_ROWS = 10;

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

export function DataPreview({ records }: { records: AcademicRecord[] }) {
  const { students } = summarize(records);
  const options = getFilterOptions(records);
  const fields = Object.keys(CSV_COLUMNS) as (keyof AcademicRecord)[];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Preview</CardTitle>
        <CardDescription>
          First {Math.min(PREVIEW_ROWS, records.length)} of {records.length} valid
          results.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <Count label="Results" value={records.length} />
          <Count label="Students" value={students} />
          <Count label="Classes" value={options.classes.length} />
          <Count label="Subjects" value={options.subjects.length} />
          <Count label="Terms" value={options.terms.length} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b">
              <tr className="text-left text-muted-foreground">
                {fields.map((f) => (
                  <th key={f} className="px-3 py-2 font-medium">
                    {CSV_COLUMNS[f]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.slice(0, PREVIEW_ROWS).map((r, i) => (
                <tr key={i} className="border-b last:border-0">
                  {fields.map((f) => (
                    <td key={f} className="px-3 py-2 tabular-nums">
                      {r[f]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
