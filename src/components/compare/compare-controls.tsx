"use client";

import { ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { GroupKey } from "@/lib/analytics/group";

export const DIMENSION_LABELS: Record<GroupKey, string> = {
  class: "Class",
  subject: "Subject",
  term: "Term",
};

export const DIMENSIONS: GroupKey[] = ["class", "subject", "term"];

type Option = { value: string; label: string; disabled?: boolean };

function ControlSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-40" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type CompareControlsProps = {
  dimension: GroupKey;
  groupA: string;
  groupB: string;
  breakdown: GroupKey;
  groupOptions: string[];
  onDimensionChange: (value: GroupKey) => void;
  onGroupAChange: (value: string) => void;
  onGroupBChange: (value: string) => void;
  onBreakdownChange: (value: GroupKey) => void;
  onSwap: () => void;
};

export function CompareControls({
  dimension,
  groupA,
  groupB,
  breakdown,
  groupOptions,
  onDimensionChange,
  onGroupAChange,
  onGroupBChange,
  onBreakdownChange,
  onSwap,
}: CompareControlsProps) {
  const toOption = (value: string) => ({ value, label: value });
  const dimensionOption = (key: GroupKey) => ({
    value: key,
    label: DIMENSION_LABELS[key],
  });

  return (
    <div className="mb-6 flex flex-wrap items-end gap-4">
      <ControlSelect
        label="Compare by"
        value={dimension}
        options={DIMENSIONS.map(dimensionOption)}
        onChange={(v) => onDimensionChange(v as GroupKey)}
      />
      <ControlSelect
        label="Group A"
        value={groupA}
        options={groupOptions.map(toOption)}
        onChange={onGroupAChange}
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Swap group A and group B"
        onClick={onSwap}
      >
        <ArrowLeftRight />
      </Button>
      <ControlSelect
        label="Group B"
        value={groupB}
        options={groupOptions.map((value) => ({
          ...toOption(value),
          disabled: value === groupA,
        }))}
        onChange={onGroupBChange}
      />
      <ControlSelect
        label="Break down by"
        value={breakdown}
        options={DIMENSIONS.filter((d) => d !== dimension).map(dimensionOption)}
        onChange={(v) => onBreakdownChange(v as GroupKey)}
      />
    </div>
  );
}
