import { PageHeader } from "@/components/layout/page-header";
import { NarrativeView } from "@/components/narratives/narrative-view";

export default function NarrativesPage() {
  return (
    <>
      <PageHeader
        title="Narratives"
        description="Generate an AI draft that explains the figures in plain English, then review, edit and accept it."
      />
      <NarrativeView />
    </>
  );
}
