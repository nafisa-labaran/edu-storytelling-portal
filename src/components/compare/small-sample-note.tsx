import { Badge } from "@/components/ui/badge";
import { SMALL_SAMPLE_THRESHOLD } from "@/lib/constants";

export function SmallSampleBadge() {
  return (
    <Badge
      // amber accent tokens: a "look carefully" marker, not an error
      className="border-chart-2/40 bg-accent text-accent-foreground"
      title={`Fewer than ${SMALL_SAMPLE_THRESHOLD} results`}
    >
      Small sample
    </Badge>
  );
}

export function SmallSampleNote() {
  return (
    <p className="mt-3 text-xs text-muted-foreground">
      <span className="font-medium">Small sample</span> means fewer than{" "}
      {SMALL_SAMPLE_THRESHOLD} results. Treat those figures with caution.
    </p>
  );
}
