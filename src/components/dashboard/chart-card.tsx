import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/layout/empty-state";

type ChartCardProps = {
  title: string;
  description: string;
  isEmpty?: boolean;
  children: React.ReactNode;
};

export function ChartCard({
  title,
  description,
  isEmpty = false,
  children,
}: ChartCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* tabular-nums lines up the numbers on axes and in tooltips */}
        <div className="h-72 w-full tabular-nums">
          {isEmpty ? (
            <EmptyState message="No results match the current filters." />
          ) : (
            children
          )}
        </div>
      </CardContent>
    </Card>
  );
}