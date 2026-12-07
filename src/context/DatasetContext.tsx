"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { AcademicRecord } from "@/lib/types";
import { SAMPLE_RECORDS } from "@/lib/data/sample";
import {
  applyFilters,
  getFilterOptions,
  NO_FILTERS,
  type FilterOptions,
  type Filters,
} from "@/lib/analytics/filters";

type Dataset = {
  records: AcademicRecord[];
  sourceName: string;
};

/** A narrative the user has reviewed and accepted, for one filter scope. */
export type AcceptedNarrative = {
  text: string;
  /** describeFilters() of the filters it was written for. */
  scope: string;
  acceptedAt: Date;
};

type DatasetContextValue = Dataset & {
  /** True while the built-in sample dataset is active. */
  isSample: boolean;
  /** Records after the current filters are applied. */
  filteredRecords: AcademicRecord[];
  filters: Filters;
  filterOptions: FilterOptions;
  setFilter: (field: keyof Filters, value: string | null) => void;
  clearFilters: () => void;
  setDataset: (dataset: Dataset) => void;
  resetToSample: () => void;
  acceptedNarrative: AcceptedNarrative | null;
  setAcceptedNarrative: (narrative: AcceptedNarrative | null) => void;
};

const SAMPLE_DATASET: Dataset = {
  records: SAMPLE_RECORDS,
  sourceName: "Sample dataset (fictional school)",
};

const DatasetContext = createContext<DatasetContextValue | null>(null);

export function DatasetProvider({ children }: { children: React.ReactNode }) {
  const [dataset, setDatasetState] = useState<Dataset>(SAMPLE_DATASET);
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [acceptedNarrative, setAcceptedNarrative] = useState<AcceptedNarrative | null>(null);

  const value = useMemo<DatasetContextValue>(() => {
    const setDataset = (next: Dataset) => {
      setDatasetState(next);
      setFilters(NO_FILTERS); // old filter values may not exist in new data
      setAcceptedNarrative(null); // it described the old data
    };

    return {
      ...dataset,
      isSample: dataset === SAMPLE_DATASET,
      filters,
      filteredRecords: applyFilters(dataset.records, filters),
      filterOptions: getFilterOptions(dataset.records),
      setFilter: (field, fieldValue) =>
        setFilters((current) => ({ ...current, [field]: fieldValue })),
      clearFilters: () => setFilters(NO_FILTERS),
      setDataset,
      resetToSample: () => setDataset(SAMPLE_DATASET),
      acceptedNarrative,
      setAcceptedNarrative,
    };
  }, [dataset, filters, acceptedNarrative]);

  return (
    <DatasetContext.Provider value={value}>{children}</DatasetContext.Provider>
  );
}

export function useDataset(): DatasetContextValue {
  const context = useContext(DatasetContext);
  if (!context) {
    throw new Error("useDataset must be used inside a DatasetProvider");
  }
  return context;
}