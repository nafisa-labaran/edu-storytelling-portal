import { z } from "zod";
import { GeminiError, generateNarrative, type GeminiErrorKind } from "@/lib/ai/gemini";
import type { NarrativeResponse } from "@/lib/ai/narrative";
import { buildNarrativePrompt } from "@/lib/ai/prompt";
import { narrativeStatsSchema } from "@/lib/ai/stats";

/** Aggregate statistics are small; anything bigger is not a valid request. */
const MAX_BODY_BYTES = 64 * 1024;

const requestSchema = z.strictObject({ stats: narrativeStatsSchema });

const ERROR_RESPONSES: Record<GeminiErrorKind, { status: number; message: string }> = {
  config: { status: 500, message: "AI narratives are not set up correctly on the server." },
  busy: {
    status: 503,
    message: "The AI service is busy right now. Please wait a minute and try again.",
  },
  blocked: { status: 502, message: "The AI service declined to write a narrative for this data." },
  invalid: { status: 502, message: "The AI service returned an unusable answer. Please try again." },
  failed: { status: 502, message: "The AI service could not be reached. Please try again." },
};

const reply = (body: NarrativeResponse, status = 200) => Response.json(body, { status });

/**
 * POST /api/narrative
 * Body: { stats: NarrativeStats } (aggregates only; validated strictly).
 * The Gemini key stays on the server; the browser never sees it.
 */
export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return reply({ ok: false, error: "The request is too large." }, 413);
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return reply({ ok: false, error: "The request is not valid JSON." }, 400);
  }

  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) {
    return reply({ ok: false, error: "The request does not contain valid statistics." }, 400);
  }
  if (parsed.data.stats.overall.results === 0) {
    return reply({ ok: false, error: "There are no results to describe." }, 400);
  }

  try {
    const { narrative, model } = await generateNarrative(buildNarrativePrompt(parsed.data.stats));
    return reply({ ok: true, narrative, model });
  } catch (error) {
    if (error instanceof GeminiError) {
      // Details go to the server log only; the browser gets a safe message.
      console.error(`[api/narrative] ${error.kind}: ${error.message}`);
      const { status, message } = ERROR_RESPONSES[error.kind];
      return reply({ ok: false, error: message }, status);
    }
    console.error("[api/narrative] unexpected error", error);
    return reply({ ok: false, error: ERROR_RESPONSES.failed.message }, 500);
  }
}
