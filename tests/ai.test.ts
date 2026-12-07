import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyFilters, NO_FILTERS } from "@/lib/analytics/filters";
import { PASS_MARK } from "@/lib/constants";
import { SAMPLE_RECORDS } from "@/lib/data/sample";
import { GeminiError, generateNarrative } from "@/lib/ai/gemini";
import { narrativeToText, type Narrative } from "@/lib/ai/narrative";
import { buildNarrativePrompt } from "@/lib/ai/prompt";
import { buildNarrativeStats, narrativeStatsSchema } from "@/lib/ai/stats";

const NARRATIVE: Narrative = {
  summary: "Average scores rose across the three terms.",
  keyFindings: ["JSS 2 had the lowest average at 56.5%."],
  caveats: ["These figures describe the data and do not explain causes."],
  questionsToExplore: ["How do JSS 2 results compare across subjects?"],
};

const sampleStats = () => buildNarrativeStats(SAMPLE_RECORDS, NO_FILTERS, PASS_MARK);

describe("buildNarrativeStats (what is sent to the AI)", () => {
  it("contains aggregates only: no student IDs or individual scores", () => {
    const json = JSON.stringify(sampleStats());
    expect(json).not.toMatch(/ST0\d\d/);
    expect(json).not.toMatch(/studentId|score"/);
  });

  it("passes its own strict schema", () => {
    expect(narrativeStatsSchema.safeParse(sampleStats()).success).toBe(true);
  });

  it("rejects extra fields such as raw records", () => {
    const withRecords = { ...sampleStats(), records: SAMPLE_RECORDS.slice(0, 2) };
    expect(narrativeStatsSchema.safeParse(withRecords).success).toBe(false);
  });

  it("rounds to one decimal place and reflects the filters", () => {
    const filters = { ...NO_FILTERS, class: "JSS 2" };
    const stats = buildNarrativeStats(applyFilters(SAMPLE_RECORDS, filters), filters, PASS_MARK);
    expect(stats.scope).toBe("Class: JSS 2 | Subject: All | Term: All");
    expect(stats.overall.results).toBe(120);
    expect(stats.overall.average).toBe(Math.round((stats.overall.average ?? 0) * 10) / 10);
    expect(stats.byTerm[0].averageChange).toBeNull();
  });
});

describe("buildNarrativePrompt", () => {
  const prompt = buildNarrativePrompt(sampleStats());

  it("states the responsible-use rules", () => {
    expect(prompt).toMatch(/do NOT claim causes/);
    expect(prompt).toMatch(/percentage points/);
    expect(prompt).toMatch(/counts results, not students/);
    expect(prompt).toMatch(/smallSample/);
    expect(prompt).toMatch(/caveats/i);
    expect(prompt).toContain(`pass mark of ${PASS_MARK}%`);
  });

  it("includes the statistics", () => {
    expect(prompt).toContain('"label": "Basic Science"');
  });
});

describe("narrativeToText", () => {
  it("produces editable text with headed sections", () => {
    const text = narrativeToText(NARRATIVE);
    expect(text).toBe(
      [
        NARRATIVE.summary,
        "Key findings\n- JSS 2 had the lowest average at 56.5%.",
        "Caveats\n- These figures describe the data and do not explain causes.",
        "Questions to explore\n- How do JSS 2 results compare across subjects?",
      ].join("\n\n")
    );
  });

  it("omits empty optional sections", () => {
    const text = narrativeToText({ ...NARRATIVE, caveats: [], questionsToExplore: [] });
    expect(text).not.toMatch(/Caveats|Questions/);
  });
});

// --- Gemini client with a fake fetch (no network) ---------------------------

const ENV = { GEMINI_API_KEY: "test-key", GEMINI_MODEL: "test-model" };
const geminiReply = (parts: { text: string; thought?: boolean }[], extra = {}) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts } }], ...extra }), { status: 200 });
const status = (code: number) => new Response("{}", { status: code });

function fakeFetch(...responses: Response[]) {
  const fn = vi.fn<typeof globalThis.fetch>();
  for (const r of responses) fn.mockResolvedValueOnce(r);
  return fn;
}
const noSleep = vi.fn<(ms: number) => Promise<void>>(async () => {});

describe("generateNarrative", () => {
  beforeEach(() => noSleep.mockClear());

  it("returns a validated narrative and sends the key in a header, not the URL", async () => {
    const fetch = fakeFetch(geminiReply([{ text: JSON.stringify(NARRATIVE) }]));
    const result = await generateNarrative("prompt", { fetch, sleep: noSleep, env: ENV });

    expect(result).toEqual({ narrative: NARRATIVE, model: "test-model" });
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toContain("/models/test-model:generateContent");
    expect(String(url)).not.toContain("test-key");
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  });

  it("ignores 'thought' parts from thinking models", async () => {
    const fetch = fakeFetch(
      geminiReply([{ text: "thinking...", thought: true }, { text: JSON.stringify(NARRATIVE) }])
    );
    const result = await generateNarrative("p", { fetch, sleep: noSleep, env: ENV });
    expect(result.narrative).toEqual(NARRATIVE);
  });

  it("retries when busy and succeeds", async () => {
    const fetch = fakeFetch(status(503), geminiReply([{ text: JSON.stringify(NARRATIVE) }]));
    await generateNarrative("p", { fetch, sleep: noSleep, env: ENV });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(noSleep).toHaveBeenCalledWith(1000);
  });

  it("falls back to the lighter model when the main one stays busy", async () => {
    const fetch = fakeFetch(status(503), status(503), geminiReply([{ text: JSON.stringify(NARRATIVE) }]));
    const result = await generateNarrative("p", { fetch, sleep: noSleep, env: ENV });
    expect(result.model).toBe("gemini-flash-lite-latest");
    const urls = fetch.mock.calls.map(([url]) => String(url));
    expect(urls[1]).toContain("/test-model:");
    expect(urls[2]).toContain("/gemini-flash-lite-latest:");
  });

  it("gives up after 4 attempts (2 per model) with a 'busy' error", async () => {
    const fetch = fakeFetch(status(503), status(429), status(503), status(503));
    await expect(generateNarrative("p", { fetch, sleep: noSleep, env: ENV })).rejects.toMatchObject({
      kind: "busy",
    });
    expect(fetch).toHaveBeenCalledTimes(4);
    expect(noSleep.mock.calls.map(([ms]) => ms)).toEqual([1000, 2000, 3000]);
  });

  it("can disable the fallback", async () => {
    const fetch = fakeFetch(status(503), status(503));
    const env = { ...ENV, GEMINI_FALLBACK_MODEL: "none" };
    await expect(generateNarrative("p", { fetch, sleep: noSleep, env })).rejects.toMatchObject({
      kind: "busy",
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retries network errors", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new TypeError("network"))
      .mockResolvedValueOnce(geminiReply([{ text: JSON.stringify(NARRATIVE) }]));
    await expect(generateNarrative("p", { fetch, sleep: noSleep, env: ENV })).resolves.toBeTruthy();
  });

  it("fails with 'config' when the key is missing, without calling Gemini", async () => {
    const fetch = fakeFetch();
    await expect(
      generateNarrative("p", { fetch, sleep: noSleep, env: { GEMINI_API_KEY: " " } })
    ).rejects.toMatchObject({ kind: "config" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not retry a rejected key", async () => {
    const fetch = fakeFetch(status(403));
    await expect(generateNarrative("p", { fetch, sleep: noSleep, env: ENV })).rejects.toMatchObject({
      kind: "config",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("uses gemini-flash-latest when GEMINI_MODEL is not set", async () => {
    const fetch = fakeFetch(geminiReply([{ text: JSON.stringify(NARRATIVE) }]));
    const result = await generateNarrative("p", { fetch, sleep: noSleep, env: { GEMINI_API_KEY: "k" } });
    expect(result.model).toBe("gemini-flash-latest");
  });

  it("rejects an answer that is not JSON or lacks the sections", async () => {
    const notJson = fakeFetch(geminiReply([{ text: "Here is your narrative!" }]));
    await expect(generateNarrative("p", { fetch: notJson, sleep: noSleep, env: ENV })).rejects.toMatchObject({
      kind: "invalid",
    });
    const wrongShape = fakeFetch(geminiReply([{ text: JSON.stringify({ summary: "x" }) }]));
    await expect(generateNarrative("p", { fetch: wrongShape, sleep: noSleep, env: ENV })).rejects.toMatchObject({
      kind: "invalid",
    });
  });

  it("reports blocked prompts", async () => {
    const fetch = fakeFetch(geminiReply([], { promptFeedback: { blockReason: "OTHER" } }));
    await expect(generateNarrative("p", { fetch, sleep: noSleep, env: ENV })).rejects.toBeInstanceOf(
      GeminiError
    );
  });
});
