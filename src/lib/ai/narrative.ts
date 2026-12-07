import { z } from "zod";

/** Shape the model must return (enforced with a JSON response schema). */
export const narrativeSchema = z.object({
  summary: z.string().trim().min(1).max(1500),
  keyFindings: z.array(z.string().trim().min(1).max(400)).min(1).max(6),
  caveats: z.array(z.string().trim().min(1).max(400)).max(6),
  questionsToExplore: z.array(z.string().trim().min(1).max(300)).max(4),
});

export type Narrative = z.infer<typeof narrativeSchema>;

/** Gemini's response schema (OpenAPI subset) mirroring narrativeSchema. */
export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    keyFindings: { type: "ARRAY", items: { type: "STRING" } },
    caveats: { type: "ARRAY", items: { type: "STRING" } },
    questionsToExplore: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["summary", "keyFindings", "caveats", "questionsToExplore"],
  propertyOrdering: ["summary", "keyFindings", "caveats", "questionsToExplore"],
} as const;

/** Turns the structured narrative into editable plain text. */
export function narrativeToText(n: Narrative): string {
  const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
  const sections = [n.summary, `Key findings\n${list(n.keyFindings)}`];
  if (n.caveats.length) sections.push(`Caveats\n${list(n.caveats)}`);
  if (n.questionsToExplore.length) {
    sections.push(`Questions to explore\n${list(n.questionsToExplore)}`);
  }
  return sections.join("\n\n");
}

/** API contract between the narratives page and /api/narrative. */
export type NarrativeResponse =
  | { ok: true; narrative: Narrative; model: string }
  | { ok: false; error: string };
