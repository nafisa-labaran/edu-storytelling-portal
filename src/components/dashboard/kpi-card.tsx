import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type KpiCardProps = {
  title: string;
  value: string;
  hint: string;
  /** The page's one focal figure: amber-tinted. */
  highlight?: boolean;
};

export function KpiCard({ title, value, hint, highlight = false }: KpiCardProps) {
  return (
    <Card className={cn(highlight && "border-chart-2/40 bg-accent/60")}>
      <CardHeader>
        <CardTitle
          className={cn(
            "text-sm font-medium tracking-normal",
            highlight ? "text-accent-foreground" : "text-muted-foreground"
          )}
        >
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}