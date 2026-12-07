import { describe, expect, it } from "vitest";
import type { AcademicRecord } from "@/lib/types";
import { summarize, toPercentage } from "@/lib/analytics/metrics";
import { summarizeBy, termTrend } from "@/lib/analytics/group";
import { SAMPLE_RECORDS } from "@/lib/data/sample";
import { applyFilters, getFilterOptions, NO_FILTERS } from "@/lib/analytics/filters";

function rec(
  studentId: string,
  cls: string,
  subject: string,
  term: string,
  score: number,
  maxScore = 100
): AcademicRecord {
  return { studentId, class: cls, subject, term, score, maxScore };
}

describe("toPercentage", () => {
  it("converts a score to a percentage of max_score", () => {
    expect(toPercentage(rec("A", "JSS 1", "Math", "First Term", 15, 20))).toBe(75);
  });
});

describe("summarize", () => {
  it("computes average, pass rate and student count", () => {
    const records = [
      rec("A", "JSS 1", "Math", "First Term", 80),
      rec("B", "JSS 1", "Math", "First Term", 50), // exactly the pass mark: passes
      rec("C", "JSS 1", "Math", "First Term", 49), // one below: fails
      rec("D", "JSS 1", "Math", "First Term", 30),
    ];
    const result = summarize(records);
    expect(result.n).toBe(4);
    expect(result.students).toBe(4);
    expect(result.average).toBeCloseTo(52.25);
    expect(result.passRate).toBe(50);
  });

  it("compares fairly across different max scores", () => {
    const result = summarize([
      rec("A", "JSS 1", "Math", "First Term", 15, 20), // 75%
      rec("B", "JSS 1", "Math", "First Term", 40, 50), // 80%
    ]);
    expect(result.average).toBeCloseTo(77.5);
  });

  it("counts a student once even with several results", () => {
    const result = summarize([
      rec("A", "JSS 1", "Math", "First Term", 60),
      rec("A", "JSS 1", "English", "First Term", 70),
    ]);
    expect(result.students).toBe(1);
    expect(result.n).toBe(2);
  });

  it("returns null (not NaN) for empty input", () => {
    const result = summarize([]);
    expect(result.average).toBeNull();
    expect(result.passRate).toBeNull();
    expect(result.n).toBe(0);
  });

  it("flags small samples below 5 records", () => {
    const make = (count: number) =>
      Array.from({ length: count }, (_, i) =>
        rec(`S${i}`, "JSS 1", "Math", "First Term", 60)
      );
    expect(summarize(make(4)).smallSample).toBe(true);
    expect(summarize(make(5)).smallSample).toBe(false);
  });
});

describe("summarizeBy", () => {
  it("groups records by class", () => {
    const result = summarizeBy(
      [
        rec("A", "JSS 1", "Math", "First Term", 80),
        rec("B", "JSS 2", "Math", "First Term", 40),
        rec("C", "JSS 1", "English", "Second Term", 60),
      ],
      "class"
    );
    expect(result.map((g) => g.label)).toEqual(["JSS 1", "JSS 2"]);
    expect(result[0].n).toBe(2);
    expect(result[0].average).toBeCloseTo(70);
    expect(result[1].average).toBeCloseTo(40);
  });

  it("sorts terms chronologically regardless of input order", () => {
    const result = summarizeBy(
      [
        rec("A", "JSS 1", "Math", "Third Term", 60),
        rec("A", "JSS 1", "Math", "First Term", 60),
        rec("A", "JSS 1", "Math", "Second Term", 60),
      ],
      "term"
    );
    expect(result.map((g) => g.label)).toEqual([
      "First Term",
      "Second Term",
      "Third Term",
    ]);
  });
});

describe("termTrend", () => {
  it("reports changes between terms in percentage points", () => {
    const trend = termTrend([
      rec("A", "JSS 1", "Math", "First Term", 40),
      rec("B", "JSS 1", "Math", "First Term", 80),
      rec("A", "JSS 1", "Math", "Second Term", 60),
      rec("B", "JSS 1", "Math", "Second Term", 80),
    ]);
    expect(trend[0].averageChange).toBeNull(); // no previous term
    expect(trend[1].averageChange).toBeCloseTo(10); // 60 -> 70
    expect(trend[1].passRateChange).toBeCloseTo(50); // 50% -> 100%
  });
});

describe("sample dataset", () => {
  it("has the expected size", () => {
    const result = summarize(SAMPLE_RECORDS);
    expect(result.n).toBe(360);
    expect(result.students).toBe(30);
  });

  it("shows Basic Science improving each term", () => {
    const trend = termTrend(
      SAMPLE_RECORDS.filter((r) => r.subject === "Basic Science")
    );
    expect(trend[1].averageChange).toBeGreaterThan(0);
    expect(trend[2].averageChange).toBeGreaterThan(0);
  });
});

describe("filters", () => {
  const data = [
    rec("A", "JSS 1", "Math", "First Term", 60),
    rec("B", "JSS 2", "Math", "Second Term", 70),
    rec("C", "JSS 2", "English", "First Term", 80),
  ];

  it("returns everything when no filters are set", () => {
    expect(applyFilters(data, NO_FILTERS)).toHaveLength(3);
  });

  it("filters by a single field", () => {
    const result = applyFilters(data, { ...NO_FILTERS, class: "JSS 2" });
    expect(result).toHaveLength(2);
  });

  it("combines filters (all must match)", () => {
    const result = applyFilters(data, {
      class: "JSS 2",
      subject: "Math",
      term: null,
    });
    expect(result).toHaveLength(1);
    expect(result[0].studentId).toBe("B");
  });

  it("returns an empty array when nothing matches", () => {
    const result = applyFilters(data, { ...NO_FILTERS, class: "JSS 3" });
    expect(result).toEqual([]);
  });

  it("derives sorted, unique options from the data", () => {
    const options = getFilterOptions(data);
    expect(options.classes).toEqual(["JSS 1", "JSS 2"]);
    expect(options.subjects).toEqual(["English", "Math"]);
    expect(options.terms).toEqual(["First Term", "Second Term"]);
  });
});