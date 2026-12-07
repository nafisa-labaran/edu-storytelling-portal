import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ValidationIssue } from "@/lib/csv/rules";

/** Long lists are cut off; fixing the first problems usually fixes many. */
const MAX_SHOWN = 100;

export function ValidationReport({ issues }: { issues: ValidationIssue[] }) {
  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.length - errorCount;
  // Errors first, then warnings; otherwise keep file order.
  const sorted = [...issues].sort(
    (a, b) => Number(a.severity === "warning") - Number(b.severity === "warning")
  );
  const shown = sorted.slice(0, MAX_SHOWN);

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {plural(errorCount, "error")}, {plural(warningCount, "warning")}
        </CardTitle>
        <CardDescription>
          {errorCount > 0
            ? "The file cannot be loaded until the errors are fixed. Correct the file and upload it again."
            : "Warnings do not stop the file from loading. Check that they are expected."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 border-b bg-card">
              <tr className="text-left text-muted-foreground">
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Line</th>
                <th className="px-3 py-2 font-medium">Column</th>
                <th className="px-3 py-2 font-medium">Problem</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((issue, i) => (
                <tr key={i} className="border-b last:border-0 align-top">
                  <td className="px-3 py-2">
                    <Badge variant={issue.severity === "error" ? "destructive" : "outline"}>
                      {issue.severity === "error" ? "Error" : "Warning"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{issue.line ?? "—"}</td>
                  <td className="px-3 py-2">{issue.column ?? "—"}</td>
                  <td className="px-3 py-2">{issue.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {issues.length > MAX_SHOWN && (
          <p className="mt-3 text-xs text-muted-foreground">
            Showing the first {MAX_SHOWN} of {issues.length} problems.
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Line numbers count the header as line 1.
        </p>
      </CardContent>
    </Card>
  );
}
