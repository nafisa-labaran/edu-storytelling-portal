import { describe, expect, it } from "vitest";
import type { AcademicRecord } from "@/lib/types";
import { compareBreakdown, compareGroups } from "@/lib/analytics/compare";
import { SAMPLE_RECORDS } from "@/lib/data/sample";
import { formatPoints } from "@/lib/format";

function rec(
  studentId: string,
  cls: string,
  subject: string,
  term: string,
  score: number
): AcademicRecord {
  return { studentId, class: cls, subject, term, score, maxScore: 100 };
}

const data = [
  rec("A", "JSS 1", "Math", "First Term", 80),
  rec("B", "JSS 1", "Math", "First Term", 40), // JSS 1 Math: avg 60, pass 50%
  rec("A", "JSS 1", "English", "Second Term", 70),
  rec("C", "JSS 2", "Math", "First Term", 50), // JSS 2 Math: avg 50, pass 100%
  rec("D", "JSS 2", "Science", "First Term", 30),
];

describe("compareGroups", () => {
  it("reports A minus B in percentage points", () => {
    const result = compareGroups(data, "class", "JSS 1", "JSS 2");
    expect(result.a.label).toBe("JSS 1");
    expect(result.a.average).toBeCloseTo(63.333, 2); // (80+40+70)/3
    expect(result.b.average).toBeCloseTo(40); // (50+30)/2
    expect(result.averageDiff).toBeCloseTo(23.333, 2);
    expect(result.passRateDiff).toBeCloseTo(66.667 - 50, 2);
  });

  it("flips the sign when the groups are swapped", () => {
    const ab = compareGroups(data, "class", "JSS 1", "JSS 2");
    const ba = compareGroups(data, "class", "JSS 2", "JSS 1");
    expect(ba.averageDiff).toBeCloseTo(-(ab.averageDiff ?? 0));
  });

  it("returns a null difference when a group has no records", () => {
    const result = compareGroups(data, "class", "JSS 1", "JSS 9");
    expect(result.b.n).toBe(0);
    expect(result.averageDiff).toBeNull();
    expect(result.passRateDiff).toBeNull();
  });
});

describe("compareBreakdown", () => {
  it("covers every value from either group, sorted", () => {
    const rows = compareBreakdown(data, "class", "JSS 1", "JSS 2", "subject");
    expect(rows.map((r) => r.label)).toEqual(["English", "Math", "Science"]);

    const math = rows.find((r) => r.label === "Math")!;
    expect(math.averageDiff).toBeCloseTo(10); // 60 - 50
    expect(math.passRateDiff).toBeCloseTo(-50); // 50% - 100%
  });

  it("gives a null difference and small-sample flag when one side is missing", () => {
    const rows = compareBreakdown(data, "class", "JSS 1", "JSS 2", "subject");
    const science = rows.find((r) => r.label === "Science")!;
    expect(science.a.n).toBe(0);
    expect(science.a.smallSample).toBe(true);
    expect(science.averageDiff).toBeNull();
  });

  it("sorts a term breakdown chronologically", () => {
    const rows = compareBreakdown(
      [
        rec("A", "JSS 1", "Math", "Third Term", 60),
        rec("B", "JSS 2", "Math", "First Term", 60),
        rec("C", "JSS 1", "Math", "Second Term", 60),
      ],
      "class",
      "JSS 1",
      "JSS 2",
      "term"
    );
    expect(rows.map((r) => r.label)).toEqual([
      "First Term",
      "Second Term",
      "Third Term",
    ]);
  });
});

describe("sample dataset comparison", () => {
  it("shows JSS 2 below JSS 1 overall and in every subject", () => {
    const overall = compareGroups(SAMPLE_RECORDS, "class", "JSS 1", "JSS 2");
    expect(overall.averageDiff).toBeGreaterThan(0);

    const rows = compareBreakdown(SAMPLE_RECORDS, "class", "JSS 1", "JSS 2", "subject");
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.averageDiff).toBeGreaterThan(0);
      expect(row.a.smallSample).toBe(false); // 10 students x 3 terms = 30 results
    }
  });
});

describe("formatPoints", () => {
  it("shows an explicit sign and unit", () => {
    expect(formatPoints(3.24)).toBe("+3.2 pp");
    expect(formatPoints(-1)).toBe("−1.0 pp");
  });

  it("shows zero without a sign, including values that round to zero", () => {
    expect(formatPoints(0)).toBe("0.0 pp");
    expect(formatPoints(-0.04)).toBe("0.0 pp");
  });

  it("shows a dash for missing data", () => {
    expect(formatPoints(null)).toBe("—");
  });
});
