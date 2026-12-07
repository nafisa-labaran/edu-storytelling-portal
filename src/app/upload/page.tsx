import { PageHeader } from "@/components/layout/page-header";
import { UploadView } from "@/components/upload/upload-view";

export default function UploadPage() {
  return (
    <>
      <PageHeader
        title="Upload"
        description="Replace the sample data with your own academic results from a CSV file."
      />
      <UploadView />
    </>
  );
}
