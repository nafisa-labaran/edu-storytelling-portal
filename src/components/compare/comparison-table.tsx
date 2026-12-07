import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { BreakdownRow } from "@/lib/analytics/compare";
import { formatPercent, formatPoints } from "@/lib/format";
import { SmallSampleBadge, SmallSampleNote } from "./small-sample-note";

type ComparisonTableProps = {
  rows: BreakdownRow[];
  aLabel: string;
  bLabel: string;
  breakdownLabel: string;
};

export function ComparisonTable({
  rows,
  aLabel,
  bLabel,
  breakdownLabel,
}: ComparisonTableProps) {
  const hasSmallSample = rows.some((r) => r.a.smallSample || r.b.smallSample);
  const th = "px-3 py-2 text-left font-medium text-muted-foreground";
  const td = "px-3 py-2 tabular-nums";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Breakdown by {breakdownLabel.toLowerCase()}</CardTitle>
        <CardDescription>
          Differences are {aLabel} minus {bLabel}, in percentage points.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b">
              <tr>
                <th className={th}>{breakdownLabel}</th>
                <th className={th}>{aLabel} average</th>
                <th className={th}>{bLabel} average</th>
                <th className={th}>Average difference</th>
                <th className={th}>Pass rate difference</th>
                <th className={th}>Results (A / B)</th>
                <th className={th}>
                  <span className="sr-only">Notes</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b last:border-0">
                  <td className="px-3 py-2 font-medium">{row.label}</td>
                  <td className={td}>{formatPercent(row.a.average)}</td>
                  <td className={td}>{formatPercent(row.b.average)}</td>
                  <td className={td}>{formatPoints(row.averageDiff)}</td>
                  <td className={td}>{formatPoints(row.passRateDiff)}</td>
                  <td className={td}>
                    {row.a.n} / {row.b.n}
                  </td>
                  <td className="px-3 py-2">
                    {(row.a.smallSample || row.b.smallSample) && <SmallSampleBadge />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {hasSmallSample && <SmallSampleNote />}
      </CardContent>
    </Card>
  );
}
