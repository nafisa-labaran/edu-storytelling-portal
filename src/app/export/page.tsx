import { PageHeader } from "@/components/layout/page-header";
import { ExportView } from "@/components/export/export-view";

export default function ExportPage() {
  return (
    <>
      <PageHeader
        title="Export Centre"
        description="Download the filtered results as CSV or a summary report as PDF."
      />
      <ExportView />
    </>
  );
}
