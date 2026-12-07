import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_FILTERS } from "@/lib/analytics/filters";
import { PASS_MARK } from "@/lib/constants";
import { SAMPLE_RECORDS } from "@/lib/data/sample";
import { GeminiError, generateNarrative } from "@/lib/ai/gemini";
import type { Narrative } from "@/lib/ai/narrative";
import { buildNarrativeStats } from "@/lib/ai/stats";
import { POST } from "@/app/api/narrative/route";

// Separate file from ai.test.ts because vi.mock applies to the whole file.

const NARRATIVE: Narrative = {
  summary: "Average scores rose across the three terms.",
  keyFindings: ["JSS 2 had the lowest average at 56.5%."],
  caveats: ["These figures describe the data and do not explain causes."],
  questionsToExplore: [],
};

const sampleStats = () => buildNarrativeStats(SAMPLE_RECORDS, NO_FILTERS, PASS_MARK);

// The Gemini call is mocked: these tests never reach the network.
vi.mock("@/lib/ai/gemini", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/gemini")>();
  return { ...actual, generateNarrative: vi.fn() };
});

const mocked = vi.mocked(generateNarrative);

describe("POST /api/narrative", () => {
  const post = (body: unknown) =>
    POST(
      new Request("http://localhost/api/narrative", {
        method: "POST",
        body: typeof body === "string" ? body : JSON.stringify(body),
      })
    );

  beforeEach(() => {
    mocked.mockReset();
    vi.restoreAllMocks();
  });

  it("returns the narrative for valid statistics", async () => {
    mocked.mockResolvedValue({ narrative: NARRATIVE, model: "m" });
    const response = await post({ stats: sampleStats() });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, narrative: NARRATIVE, model: "m" });
    expect(mocked.mock.calls[0][0]).toMatch(/do NOT claim causes/);
  });

  it("rejects raw records smuggled into the request", async () => {
    const response = await post({ stats: sampleStats(), records: SAMPLE_RECORDS });
    expect(response.status).toBe(400);
    expect(mocked).not.toHaveBeenCalled();
  });

  it("rejects invalid JSON, oversized bodies and empty data", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post("x".repeat(70_000))).status).toBe(413);
    const empty = buildNarrativeStats([], NO_FILTERS, PASS_MARK);
    expect((await post({ stats: empty })).status).toBe(400);
    expect(mocked).not.toHaveBeenCalled();
  });

  it("turns a busy Gemini into a 503 with a friendly message", async () => {
    mocked.mockImplementation(async () => {
      throw new GeminiError("busy", "internal detail");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await post({ stats: sampleStats() });
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.ok).toBe(false);
    expect(body.error).toMatch(/busy/);
    expect(body.error).not.toContain("internal detail");
  });
});
