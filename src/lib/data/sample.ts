import type { AcademicRecord } from "@/lib/types";

// Seeded random number generator (mulberry32): same seed, same sequence.
function createRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLASSES = [
  { name: "JSS 1", firstStudent: 1, base: 66 },
  { name: "JSS 2", firstStudent: 11, base: 56 }, // weakest class
  { name: "JSS 3", firstStudent: 21, base: 63 },
] as const;

const SUBJECTS = [
  { name: "Mathematics", offset: -5, termGain: 1 },
  { name: "English", offset: 3, termGain: 1 },
  { name: "Basic Science", offset: -1, termGain: 6 }, // improves each term
  { name: "Social Studies", offset: 2, termGain: 0 },
] as const;

const TERMS = ["First Term", "Second Term", "Third Term"] as const;
const STUDENTS_PER_CLASS = 10;

function generateSampleRecords(): AcademicRecord[] {
  const random = createRandom(2024);
  // Sum of three uniforms is roughly bell-shaped; this gives a spread around 0.
  const spread = (size: number) => (random() + random() + random() - 1.5) * size;

  const records: AcademicRecord[] = [];

  // Each student gets a fixed ability, so strong students stay strong.
  const ability = new Map<string, number>();

  TERMS.forEach((term, termIndex) => {
    for (const cls of CLASSES) {
      for (let i = 0; i < STUDENTS_PER_CLASS; i++) {
        const id = `ST${String(cls.firstStudent + i).padStart(3, "0")}`;
        if (!ability.has(id)) ability.set(id, spread(12));

        for (const subject of SUBJECTS) {
          const raw =
            cls.base +
            (ability.get(id) ?? 0) +
            subject.offset +
            subject.termGain * termIndex +
            spread(10);
          const score = Math.max(0, Math.min(100, Math.round(raw)));

          records.push({
            studentId: id,
            class: cls.name,
            subject: subject.name,
            term,
            score,
            maxScore: 100,
          });
        }
      }
    }
  });

  return records;
}

export const SAMPLE_RECORDS: AcademicRecord[] = generateSampleRecords();