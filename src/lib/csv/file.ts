import { MAX_FILE_BYTES, type ValidationIssue } from "./rules";

/** Checks run before the file is read: name and size only. */
export function checkFile(file: { name: string; size: number }): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!file.name.toLowerCase().endsWith(".csv")) {
    issues.push({ severity: "error", message: "The file must be a .csv file." });
  }
  if (file.size === 0) {
    issues.push({ severity: "error", message: "The file is empty." });
  } else if (file.size > MAX_FILE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    issues.push({
      severity: "error",
      message: `The file is ${mb} MB. The limit is 2 MB.`,
    });
  }

  return issues;
}
