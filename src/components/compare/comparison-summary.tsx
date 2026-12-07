import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CHART_COLORS } from "@/components/dashboard/chart-theme";
import type { Comparison } from "@/lib/analytics/compare";
import type { GroupSummary } from "@/lib/analytics/group";
import { formatPercent, formatPoints } from "@/lib/format";
import { SmallSampleBadge } from "./small-sample-note";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

function GroupCard({
  tag,
  color,
  group,
}: {
  tag: string;
  color: string;
  group: GroupSummary;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <span
            className="inline-block size-2.5 rounded-full"
            style={{ backgroundColor: color }}
            aria-hidden
          />
          Group {tag}: <span className="text-foreground">{group.label}</span>
          {group.smallSample && <SmallSampleBadge />}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        <div className="text-3xl font-semibold tracking-tight">
          {formatPercent(group.average)}
        </div>
        <p className="mb-2 text-xs text-muted-foreground">Average score</p>
        <Stat label="Pass rate" value={formatPercent(group.passRate)} />
        <Stat label="Students" value={String(group.students)} />
        <Stat label="Results" value={String(group.n)} />
      </CardContent>
    </Card>
  );
}

export function ComparisonSummary({ comparison }: { comparison: Comparison }) {
  const { a, b, averageDiff, passRateDiff } = comparison;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <GroupCard tag="A" color={CHART_COLORS.primary} group={a} />
      <GroupCard tag="B" color={CHART_COLORS.secondary} group={b} />
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Difference (A − B)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          <div className="text-3xl font-semibold tracking-tight">
            {formatPoints(averageDiff)}
          </div>
          <p className="mb-2 text-xs text-muted-foreground">Average score</p>
          <Stat label="Pass rate" value={formatPoints(passRateDiff)} />
          <p className="pt-2 text-xs text-muted-foreground">
            In percentage points. Positive means {a.label} is higher.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
