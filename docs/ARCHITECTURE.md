# Architecture

This document explains how the Education Data Storytelling Portal is put together and why. For setup and feature lists, see the [README](../README.md).

## 1. Overview

The app is a Next.js 16 (App Router) application written in strict TypeScript. It has five pages and one server route:

| Route | Type | Purpose |
| --- | --- | --- |
| `/` | Page (client components) | Dashboard: filters, KPIs, two charts |
| `/compare` | Page | Compare two classes, subjects or terms |
| `/narratives` | Page | Generate, edit and accept an AI narrative |
| `/export` | Page | Download CSV and PDF |
| `/upload` | Page | Validate and load a CSV file |
| `/api/narrative` | Route handler (server, `POST`) | Calls Gemini with the server-side key |

There is no database, no authentication and no background job. All data lives in browser memory for the length of a visit.

## 2. Layers

```
src/app/            Routes. Each page is a thin server component that renders a page header plus client components.
src/components/     React UI. ui/ = shadcn primitives; layout/ = shell, logo, theme; one folder per feature.
src/context/        DatasetContext: the single source of app state.
src/lib/            Plain TypeScript, no React. analytics/, csv/, pdf/, ai/, data/ plus small helpers.
tests/              Vitest unit tests for src/lib and the API route.
```

The main rule is that **all calculations live in `src/lib` as pure functions**. Components only call them, inside `useMemo`, and render the results. This keeps the numbers testable without a browser, and it means the Dashboard, Compare, PDF and AI narrative all use the same definitions.

## 3. State: `DatasetContext`

`src/context/DatasetContext.tsx` holds:

- `records` and `sourceName`: the active dataset, either the sample or an uploaded file. `isSample` says which.
- `filters`: class, subject and term, each a value or `null` (meaning "All"). These are shared by the Dashboard, Narratives and Export pages.
- `filteredRecords` and `filterOptions`: derived values, recomputed when the records or filters change.
- `acceptedNarrative`: the text the user accepted, plus the filter scope it describes.

Loading a new dataset resets the filters, because the old values may not exist in the new data. It also clears the accepted narrative, because it described the old data.

React context is enough here: there is one dataset, a few hundred to 5,000 rows, and a handful of consumers. A state library would add a dependency without solving a real problem.

## 4. Data flow

```mermaid
flowchart LR
    S[Sample data] --> C
    U[CSV file] --> V[checkFile + parseAcademicCsv] -->|no errors + Load| C
    C[DatasetContext] --> F[applyFilters]
    F --> A[summarize / summarizeBy / termTrend]
    A --> UI[KPIs and charts]
    C --> CMP[compareGroups / compareBreakdown] --> CV[Compare page]
    F --> E[recordsToCsv] --> CSV[CSV download]
    A --> R[buildReportData] --> PDF[createReportPdf]
    F --> ST[buildNarrativeStats] -->|aggregates only| API["/api/narrative"] --> G[Gemini]
    G --> D[Editable draft] -->|reviewed + accepted| C
```

## 5. Key design decisions

| Decision | Why | Trade-off |
| --- | --- | --- |
| No database or authentication | The brief is a demonstration with fictional or user-supplied data. Nothing needs to persist or be shared. | Data is lost on refresh, and the API route has no rate limiting. |
| Analytics in the browser | The data is small (5,000 rows at most), so results update instantly with no server round trip. | It would not scale to very large datasets. |
| One server route only | The Gemini API key must never reach the browser. | The app cannot run AI features as a purely static site. |
| Percentages before averaging | Results with different maximum scores (out of 20, out of 100) become comparable. | Each result counts equally, whatever its maximum. |
| Per-result pass rate | It is simple, transparent and matches what one record means. | It is not a per-student measure. The UI and the prompt say so explicitly. |
| Upload is all-or-nothing | A partly wrong file must not quietly change the figures. | The user has to fix every error before loading. |
| PapaParse in `header: false` mode | The app controls header matching, duplicate detection and exact line numbers. | A little more code than `header: true`. |
| Zod for row and API validation | Declarative rules with per-field messages, shared types, and strict objects. | Zod 4 still runs object refinements after a field fails, so range checks run separately (see `parse.ts`). |
| Gemini through REST `fetch`, no SDK | One request, easy to read, and easy to test with a fake `fetch`. | Request and response types are written by hand. |
| Structured JSON output | Gemini is given a response schema and Zod validates the answer, so the UI always gets the expected sections. | Free-form prose is not possible. |
| Retries, then a fallback model | During testing, Gemini often answered "high demand" (HTTP 503). | It can take about 45 seconds before the user sees "busy". |
| PDF tables with bars, not chart images | jsPDF can draw these directly, with no capture library and no canvas. | Dashboard charts are not in the PDF. |
| jsPDF loaded on demand | It keeps every page's initial JavaScript small. | The first PDF has a short load delay. |
| Light theme by default, with a manual toggle | The design is made for light, and a script in `<head>` avoids a flash on load. | The OS dark-mode setting is ignored until the user toggles. |

## 6. Server boundary and secrets

- `src/lib/ai/gemini.ts` is the only file that reads `GEMINI_API_KEY`. It starts with `import "server-only"`, so importing it from client code fails the build.
- The key is sent in the `x-goog-api-key` header, never in a URL. It has no `NEXT_PUBLIC_` prefix, so Next.js never inlines it into client bundles. This was checked by searching `.next/static` after a build.
- `/api/narrative` limits the request to 64 KB and validates it with a strict schema, so unknown fields such as raw records are rejected. It returns fixed user-facing messages and logs details only on the server.

## 7. Responsible AI design

These rules are summarised in the README under "AI narratives and responsible use":

- Only aggregate statistics are sent, and the user can view the exact JSON first.
- The prompt forbids causal claims, requires caveats, and fixes how percentages and pass rates are described.
- The output is a draft. Accepting it requires an explicit "I have checked the figures" tick, which is cleared on every edit.
- A draft or accepted narrative is tied to the filters it was written for. It cannot be accepted, or exported, for different filters.

## 8. Styling

The look comes from CSS variables (design tokens) in `src/app/globals.css`, mapped to Tailwind colours through `@theme inline`. Components use token classes such as `bg-card`, `text-muted-foreground` and `bg-chart-2`, and charts use `var(--chart-1)` and similar, so one set of values drives both themes. See "Design system" in [REFERENCE.md](REFERENCE.md#design-system).

## 9. Testing approach

Pure functions are tested directly with small hand-made inputs, plus the seeded sample dataset for the built-in patterns. The Gemini client is tested with a fake `fetch`, and the API route with the client mocked, so tests need no key or network. See [TESTING_EVIDENCE.md](TESTING_EVIDENCE.md).
