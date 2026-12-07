"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { useDataset } from "@/context/DatasetContext";
import { narrativeToText, type NarrativeResponse } from "@/lib/ai/narrative";
import { buildNarrativeStats } from "@/lib/ai/stats";
import { PASS_MARK } from "@/lib/constants";

type Draft = { text: string; scope: string; model: string };

export function NarrativeView() {
  const { filteredRecords, filters, acceptedNarrative, setAcceptedNarrative } = useDataset();
  const stats = useMemo(
    () => buildNarrativeStats(filteredRecords, filters, PASS_MARK),
    [filteredRecords, filters]
  );
  const scope = stats.scope;

  const [draft, setDraft] = useState<Draft | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEmpty = filteredRecords.length === 0;
  const draftIsStale = draft !== null && draft.scope !== scope;
  const acceptedHere = acceptedNarrative?.scope === scope ? acceptedNarrative : null;

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/narrative", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stats }),
      });
      const body = (await response.json()) as NarrativeResponse;
      if (body.ok) {
        setDraft({ text: narrativeToText(body.narrative), scope, model: body.model });
        setReviewed(false);
      } else {
        setError(body.error);
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const accept = () => {
    if (!draft || !reviewed || draftIsStale) return;
    setAcceptedNarrative({ text: draft.text.trim(), scope, acceptedAt: new Date() });
  };

  return (
    <>
      <FilterBar />

      <div className="mb-6 rounded-lg border bg-card p-4 text-sm">
        <p>
          The AI writes a <strong>draft</strong> from summary figures only (averages,
          pass rates and counts for the current filters). Student IDs and individual
          scores are never sent. Drafts can be wrong: check every figure against the
          dashboard before accepting. The narrative describes patterns; it cannot
          explain why they happen.
        </p>
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            See exactly what will be sent to the AI
          </summary>
          <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-muted p-3 font-mono text-xs">
            {JSON.stringify(stats, null, 2)}
          </pre>
        </details>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button onClick={generate} disabled={isEmpty || loading}>
          <Sparkles />
          {loading ? "Writing draft…" : draft ? "Generate a new draft" : "Generate draft"}
        </Button>
        <span className="text-xs text-muted-foreground">Scope: {scope}</span>
      </div>

      {isEmpty && (
        <p className="mb-6 text-sm text-muted-foreground">
          No results match the current filters. Change the filters to generate a narrative.
        </p>
      )}
      {stats.overall.smallSample && !isEmpty && (
        <p className="mb-6 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
          Only {stats.overall.results} results match. Any narrative about so few results
          is unreliable.
        </p>
      )}
      {error && (
        <p className="mb-6 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {draft && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                Draft <Badge variant="outline">AI-generated</Badge>
              </CardTitle>
              <CardDescription>
                Edit freely. Remove anything that is wrong or that suggests a cause.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {draftIsStale && (
                <p className="rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground" role="status">
                  The filters have changed since this draft was written ({draft.scope}).
                  Generate a new draft for the current filters.
                </p>
              )}
              <label htmlFor="narrative-draft" className="sr-only">
                Narrative draft
              </label>
              <textarea
                id="narrative-draft"
                value={draft.text}
                onChange={(e) => {
                  setDraft({ ...draft, text: e.target.value });
                  setReviewed(false);
                }}
                rows={16}
                className="w-full rounded-lg border border-input bg-card p-3 text-sm leading-relaxed focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                  disabled={draftIsStale}
                  className="mt-0.5"
                />
                I have read this text and checked its figures against the dashboard.
              </label>
              <p className="text-xs text-muted-foreground">Model: {draft.model}</p>
            </CardContent>
            <CardFooter className="gap-2">
              <Button
                onClick={accept}
                disabled={!reviewed || draftIsStale || draft.text.trim() === ""}
              >
                Accept narrative
              </Button>
              <Button variant="ghost" onClick={() => setDraft(null)}>
                Discard draft
              </Button>
            </CardFooter>
          </Card>
        )}

        {acceptedHere && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckCircle2 className="size-4 text-chart-3" aria-hidden />
                Accepted narrative
              </CardTitle>
              <CardDescription>
                Accepted {acceptedHere.acceptedAt.toLocaleString("en-GB")} for{" "}
                {acceptedHere.scope}. It is included in the PDF report on the{" "}
                <Link href="/export" className="underline">
                  Export
                </Link>{" "}
                page for these filters.
                {draft && draft.text.trim() !== acceptedHere.text && !draftIsStale &&
                  " The draft has changes that are not accepted yet."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{acceptedHere.text}</p>
            </CardContent>
            <CardFooter>
              <Button variant="ghost" onClick={() => setAcceptedNarrative(null)}>
                Remove accepted narrative
              </Button>
            </CardFooter>
          </Card>
        )}
      </div>

      {acceptedNarrative && !acceptedHere && (
        <p className="mt-4 text-sm text-muted-foreground">
          You have an accepted narrative for different filters ({acceptedNarrative.scope}).
          Switch back to those filters to see it.
        </p>
      )}
    </>
  );
}
