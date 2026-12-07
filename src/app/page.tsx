import { PageHeader } from "@/components/layout/page-header";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { KpiSection } from "@/components/dashboard/kpi-section";
import { SubjectChart } from "@/components/dashboard/subject-chart";
import { TrendChart } from "@/components/dashboard/trend-chart";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Key performance indicators and charts for the selected cohort."
      />
      <FilterBar />
      <KpiSection />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <SubjectChart />
        <TrendChart />
      </div>
    </>
  );
}