import "server-only";
import { GEMINI_RESPONSE_SCHEMA, narrativeSchema, type Narrative } from "./narrative";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
export const DEFAULT_MODEL = "gemini-flash-latest";
/** Lighter model tried when the main one stays busy. "none" disables it. */
export const DEFAULT_FALLBACK_MODEL = "gemini-flash-lite-latest";

/** Statuses worth retrying: rate limit and temporary server problems. */
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const ATTEMPTS_PER_MODEL = 2;
/** Wait before attempt 2, 3, 4 (main model twice, then fallback twice). */
const RETRY_DELAYS_MS = [1000, 2000, 3000];
const ATTEMPT_TIMEOUT_MS = 30_000;

export type GeminiErrorKind = "config" | "busy" | "blocked" | "invalid" | "failed";

export class GeminiError extends Error {
  constructor(
    readonly kind: GeminiErrorKind,
    message: string
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

type Deps = {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  env?: Record<string, string | undefined>;
};

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
};

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Calls Gemini's generateContent REST endpoint and returns a validated
 * narrative. The API key is read from the server environment only.
 */
export async function generateNarrative(
  prompt: string,
  { fetch: doFetch = fetch, sleep = defaultSleep, env = process.env }: Deps = {}
): Promise<{ narrative: Narrative; model: string }> {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiError("config", "GEMINI_API_KEY is not set on the server.");
  }
  const primary = env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const fallbackSetting = env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL;
  const fallback =
    fallbackSetting.toLowerCase() === "none" || fallbackSetting === primary ? null : fallbackSetting;
  const plan = [primary, fallback]
    .filter((m): m is string => m !== null)
    .flatMap((m) => Array<string>(ATTEMPTS_PER_MODEL).fill(m));

  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      responseMimeType: "application/json",
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  });

  let response: Response | null = null;
  let model = primary;
  for (const [attempt, attemptModel] of plan.entries()) {
    if (attempt > 0) await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 3000);
    model = attemptModel;
    try {
      response = await doFetch(`${API_BASE}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body,
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
    } catch {
      response = null; // network error or timeout: retry
      continue;
    }
    if (!RETRYABLE.has(response.status)) break;
  }

  if (response === null || RETRYABLE.has(response.status)) {
    throw new GeminiError("busy", "Gemini is busy or unreachable.");
  }
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw new GeminiError("config", `Gemini rejected the request (HTTP ${response.status}). Check the API key.`);
  }
  if (response.status === 404) {
    throw new GeminiError(
      "config",
      `Gemini model "${model}" was not found. Check GEMINI_MODEL / GEMINI_FALLBACK_MODEL.`
    );
  }
  if (!response.ok) {
    throw new GeminiError("failed", `Gemini returned HTTP ${response.status}.`);
  }

  const data = (await response.json()) as GeminiResponse;
  const candidate = data.candidates?.[0];
  if (data.promptFeedback?.blockReason || candidate?.finishReason === "SAFETY") {
    throw new GeminiError("blocked", "Gemini declined to answer this request.");
  }

  // Thinking models may return "thought" parts; only the answer is used.
  const text = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GeminiError("invalid", "Gemini's answer was not valid JSON.");
  }
  const parsed = narrativeSchema.safeParse(json);
  if (!parsed.success) {
    throw new GeminiError("invalid", "Gemini's answer did not have the expected sections.");
  }
  return { narrative: parsed.data, model };
}
