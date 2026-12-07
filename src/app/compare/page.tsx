import { PageHeader } from "@/components/layout/page-header";
import { CompareView } from "@/components/compare/compare-view";

export default function ComparePage() {
  return (
    <>
      <PageHeader
        title="Compare"
        description="Compare two classes, subjects or terms side by side, with differences in percentage points."
      />
      <CompareView />
    </>
  );
}
