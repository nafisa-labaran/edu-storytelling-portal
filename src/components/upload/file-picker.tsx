"use client";

import { useId, useState } from "react";
import { FileUp } from "lucide-react";
import { cn } from "@/lib/utils";

type FilePickerProps = {
  disabled?: boolean;
  onFile: (file: File) => void;
};

/** Click-to-browse or drag-and-drop area for a single CSV file. */
export function FilePicker({ disabled = false, onFile }: FilePickerProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  return (
    <label
      htmlFor={inputId}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && !disabled) onFile(file);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-card p-8 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        dragging ? "border-primary bg-secondary" : "hover:border-primary/50 hover:bg-secondary/50",
        disabled && "pointer-events-none opacity-60"
      )}
    >
      <FileUp className="size-6 text-primary" aria-hidden />
      <span className="text-sm font-medium">
        Drop a CSV file here, or click to choose one
      </span>
      <span className="text-xs text-muted-foreground">
        .csv only, up to 2 MB and 5,000 rows
      </span>
      <input
        id={inputId}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = ""; // allow choosing the same file again
        }}
      />
    </label>
  );
}
