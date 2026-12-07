import { describe, expect, it } from "vitest";
import { parseAcademicCsv, hasErrors } from "@/lib/csv/parse";
import { checkFile } from "@/lib/csv/file";
import { recordsToCsv } from "@/lib/csv/serialize";
import { MAX_FILE_BYTES, MAX_ROWS } from "@/lib/csv/rules";
import { SAMPLE_RECORDS } from "@/lib/data/sample";

const HEADER = "student_id,class,subject,term,score,max_score";
const csv = (...lines: string[]) => [HEADER, ...lines].join("\n");

const errors = (text: string) =>
  parseAcademicCsv(text).issues.filter((i) => i.severity === "error");
const warnings = (text: string) =>
  parseAcademicCsv(text).issues.filter((i) => i.severity === "warning");

describe("parseAcademicCsv: valid input", () => {
  it("parses rows into records", () => {
    const result = parseAcademicCsv(
      csv("ST001,JSS 1,Mathematics,First Term,64,100", "ST002,JSS 1,English,First Term,15,20")
    );
    expect(result.issues).toEqual([]);
    expect(result.dataRowCount).toBe(2);
    expect(result.records[1]).toEqual({
      studentId: "ST002",
      class: "JSS 1",
      subject: "English",
      term: "First Term",
      score: 15,
      maxScore: 20,
    });
  });

  it("accepts headers in any case, order and spacing, with a BOM", () => {
    const text = "﻿ Max Score ,TERM,Subject,Class,Student-ID,score\n100,First Term,Maths,JSS 1,ST001,70";
    const result = parseAcademicCsv(text);
    expect(result.issues).toEqual([]);
    expect(result.records[0].studentId).toBe("ST001");
    expect(result.records[0].maxScore).toBe(100);
  });

  it("trims values, handles quoted commas and CRLF line endings", () => {
    const result = parseAcademicCsv(
      `${HEADER}\r\n ST001 ,"JSS 1, Gold",Mathematics,First Term, 64 ,100\r\n`
    );
    expect(result.issues).toEqual([]);
    expect(result.records[0].class).toBe("JSS 1, Gold");
    expect(result.records[0].score).toBe(64);
  });

  it("ignores blank lines but keeps correct line numbers", () => {
    const result = parseAcademicCsv(
      csv("ST001,JSS 1,Maths,First Term,64,100", "", ",,,,,", "ST002,JSS 1,Maths,First Term,abc,100")
    );
    expect(result.dataRowCount).toBe(2);
    const [issue] = result.issues;
    expect(issue.line).toBe(5);
    expect(issue.column).toBe("score");
  });
});

describe("parseAcademicCsv: file-level errors", () => {
  it("rejects an empty file", () => {
    expect(hasErrors(parseAcademicCsv("").issues)).toBe(true);
  });

  it("rejects a header with no data rows", () => {
    expect(errors(HEADER)[0].message).toMatch(/no data rows/);
  });

  it("reports each missing required column", () => {
    const issues = errors("student_id,class,subject,score\nST1,JSS 1,Maths,50");
    expect(issues.map((i) => i.column)).toEqual(["term", "max_score"]);
  });

  it("rejects duplicate column names", () => {
    expect(errors(`${HEADER},score\nST1,JSS 1,Maths,First Term,50,100,60`)[0].message).toMatch(
      /appears more than once/
    );
  });

  it("rejects an unclosed quote", () => {
    expect(errors(csv('ST1,"JSS 1,Maths,First Term,50,100'))[0].message).toMatch(/quoted value/);
  });

  it(`rejects more than ${MAX_ROWS} data rows`, () => {
    const rows = Array.from({ length: MAX_ROWS + 1 }, (_, i) => `S${i},JSS 1,Maths,First Term,50,100`);
    const result = parseAcademicCsv(csv(...rows));
    expect(result.records).toEqual([]);
    expect(result.issues[0].message).toMatch(/limit is 5,000/);
  });

  it(`accepts exactly ${MAX_ROWS} data rows`, () => {
    const rows = Array.from({ length: MAX_ROWS }, (_, i) => `S${i},JSS 1,Maths,First Term,50,100`);
    expect(parseAcademicCsv(csv(...rows)).records).toHaveLength(MAX_ROWS);
  });
});

describe("parseAcademicCsv: row errors", () => {
  const rowError = (line: string) => errors(csv(line));

  it("flags an empty required value, with its column and line", () => {
    const [issue] = rowError("ST1,,Maths,First Term,50,100");
    expect(issue).toMatchObject({ line: 2, column: "class", message: "class is empty." });
  });

  it("flags missing values in a short row", () => {
    expect(rowError("ST1,JSS 1,Maths").map((i) => i.column)).toEqual(["term", "score", "max_score"]);
  });

  it("flags a non-numeric score", () => {
    expect(rowError("ST1,JSS 1,Maths,First Term,fifty,100")[0].message).toBe("score is not a number.");
  });

  it("flags max_score of zero or less", () => {
    expect(rowError("ST1,JSS 1,Maths,First Term,0,0")[0].column).toBe("max_score");
  });

  it("flags a negative score", () => {
    expect(rowError("ST1,JSS 1,Maths,First Term,-1,100")[0].message).toMatch(/negative/);
  });

  it("flags a score above max_score", () => {
    expect(rowError("ST1,JSS 1,Maths,First Term,101,100")[0].message).toMatch(/greater than max_score/);
  });

  it("allows score equal to max_score and score of zero", () => {
    expect(errors(csv("ST1,JSS 1,Maths,First Term,100,100", "ST2,JSS 1,Maths,First Term,0,100"))).toEqual([]);
  });

  it("rejects conflicting results for the same student, subject and term", () => {
    const issues = errors(csv("ST1,JSS 1,Maths,First Term,50,100", "ST1,JSS 1,Maths,First Term,70,100"));
    expect(issues[0]).toMatchObject({ line: 3 });
    expect(issues[0].message).toMatch(/line 2/);
  });
});

describe("parseAcademicCsv: warnings", () => {
  it("warns about extra columns and still loads", () => {
    const result = parseAcademicCsv(`${HEADER},teacher\nST1,JSS 1,Maths,First Term,50,100,Mr X`);
    expect(hasErrors(result.issues)).toBe(false);
    expect(result.issues[0].message).toMatch(/teacher/);
    expect(result.records).toHaveLength(1);
  });

  it("warns about extra values in a row", () => {
    expect(warnings(csv("ST1,JSS 1,Maths,First Term,50,100,extra"))[0].line).toBe(2);
  });

  it("warns once per non-standard term name", () => {
    const issues = warnings(csv("ST1,JSS 1,Maths,Term 1,50,100", "ST2,JSS 1,Maths,Term 1,60,100"));
    expect(issues).toHaveLength(1);
    expect(issues[0].message).toMatch(/"Term 1"/);
  });

  it("warns about an exact duplicate row and drops it", () => {
    const result = parseAcademicCsv(
      csv("ST1,JSS 1,Maths,First Term,50,100", "ST1,JSS 1,Maths,First Term,50,100")
    );
    expect(hasErrors(result.issues)).toBe(false);
    expect(result.issues[0]).toMatchObject({ severity: "warning", line: 3 });
    expect(result.records).toHaveLength(1);
  });
});

describe("checkFile", () => {
  it("accepts a .csv file within the size limit", () => {
    expect(checkFile({ name: "Results.CSV", size: 1000 })).toEqual([]);
  });

  it("rejects other extensions", () => {
    expect(checkFile({ name: "results.xlsx", size: 1000 })[0].message).toMatch(/\.csv/);
  });

  it("rejects files over 2 MB and empty files", () => {
    expect(checkFile({ name: "a.csv", size: MAX_FILE_BYTES + 1 })[0].message).toMatch(/2 MB/);
    expect(checkFile({ name: "a.csv", size: MAX_FILE_BYTES })).toEqual([]);
    expect(checkFile({ name: "a.csv", size: 0 })[0].message).toMatch(/empty/);
  });
});

describe("recordsToCsv", () => {
  it("round-trips the sample dataset through the parser unchanged", () => {
    const text = recordsToCsv(SAMPLE_RECORDS);
    expect(text.split(/\r?\n/)[0]).toBe(HEADER);
    const result = parseAcademicCsv(text);
    expect(result.issues).toEqual([]);
    expect(result.records).toEqual(SAMPLE_RECORDS);
  });
});
