"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDataset } from "@/context/DatasetContext";
import type { Filters } from "@/lib/analytics/filters";

const ALL = "__all__";

type FilterSelectProps = {
  label: string;
  value: string | null;
  options: string[];
  onChange: (value: string | null) => void;
};

function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select
        value={value ?? ALL}
        onValueChange={(v) => onChange(v === ALL ? null : v)}
      >
        <SelectTrigger className="w-40" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function FilterBar() {
  const { filters, filterOptions, setFilter, clearFilters } = useDataset();
  const hasActiveFilter = Object.values(filters).some((v) => v !== null);

  const handle = (field: keyof Filters) => (value: string | null) =>
    setFilter(field, value);

  return (
    <div className="mb-6 flex flex-wrap items-end gap-4">
      <FilterSelect
        label="Class"
        value={filters.class}
        options={filterOptions.classes}
        onChange={handle("class")}
      />
      <FilterSelect
        label="Subject"
        value={filters.subject}
        options={filterOptions.subjects}
        onChange={handle("subject")}
      />
      <FilterSelect
        label="Term"
        value={filters.term}
        options={filterOptions.terms}
        onChange={handle("term")}
      />
      {hasActiveFilter && (
        <Button variant="ghost" onClick={clearFilters}>
          Clear filters
        </Button>
      )}
    </div>
  );
}