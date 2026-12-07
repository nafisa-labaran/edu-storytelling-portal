# Education Data Storytelling Portal

A web app that helps school administrators understand academic results. It turns a table of student scores into KPIs, charts and comparisons, exports CSV and PDF reports, and drafts plain-English narratives with Google Gemini for the user to review and accept. It uses a built-in fictional dataset or an uploaded CSV. Everything runs in the browser except one server route, which keeps the Gemini API key secret.

**Live demo:** https://edu-storytelling-portal.vercel.app/

> AI Narratives on the live site only works if `GEMINI_API_KEY` is set in the Vercel project's environment variables. Every other feature works without it.

Full details: [`docs/REFERENCE.md`](docs/REFERENCE.md) has the full project tree, calculations, CSV rules and design tokens, and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) explains the design decisions.

## Features

| Feature | Route | Status | What it does |
| --- | --- | --- | --- |
| Dashboard | `/` | Done | KPI cards and charts by subject and term, with class, subject and term filters |
| Cohort Comparison | `/compare` | Done | Two classes, subjects or terms side by side, with differences in percentage points |
| AI Data Narratives | `/narratives` | Done | Gemini drafts an explanation of the figures. The user edits it, confirms they checked it, then accepts it. |
| Export Centre | `/export` | Done | Filtered results as CSV, and a one-page PDF summary (with the accepted narrative) |
| CSV Upload | `/upload` | Done | Validates a CSV in the browser, reports errors by line and column, then loads it |

## Tech stack

| Technology | Why it is used |
| --- | --- |
| Next.js 16 (App Router) | Routing for the five pages and the one server route; `next/font` for fonts |
| TypeScript (strict) | Catches data and calculation errors at compile time |
| Tailwind CSS 4 | Styling through design tokens, so light and dark themes share the same classes |
| shadcn/ui | Accessible UI primitives kept in the repo |
| Recharts | Dashboard and comparison charts |
| PapaParse | Robust CSV parsing and writing in the browser |
| Zod | Validates uploaded rows, the narrative request and Gemini's answer |
| Google Gemini (REST) | Drafts the narratives, called only from the server (guarded by `server-only`) |
| jsPDF | Builds the PDF report in the browser, loaded only when needed |
| Vitest | Unit tests for the logic and the API route |

## Getting started

**Prerequisites:** Node.js 20.9 or later, and npm.

```powershell
npm install        # install dependencies
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the production build
npm run lint       # ESLint
npm test           # run the tests
```

**Environment (AI Narratives only):**

```powershell
Copy-Item .env.example .env.local   # then set GEMINI_API_KEY in .env.local
```

The file must be named `.env.local`, with the dot. Restart `npm run dev` after editing it. The key is read only on the server and never reaches the browser. The optional model settings are listed in [REFERENCE.md](docs/REFERENCE.md#environment-variables).

## Project structure

```
src/app/            Pages (/, /compare, /narratives, /export, /upload) and api/narrative/route.ts
src/components/     ui/ (shadcn), layout/ (shell, logo, theme), dashboard/, compare/, upload/, export/, narratives/
src/context/        DatasetContext: active data, filters, accepted narrative
src/lib/            Pure logic: analytics/, csv/, pdf/, ai/, data/ (sample generator)
tests/              Vitest tests (88 tests in 6 files)
docs/               Architecture, reference, testing evidence, demo script, AI use reflection
```

The full annotated tree is in [REFERENCE.md](docs/REFERENCE.md#project-structure).

## Architecture and data flow

```mermaid
flowchart LR
    S[Sample data] --> C
    U[Uploaded CSV] --> V[Validate] -->|no errors| C
    C[DatasetContext] --> F[Filters] --> A[Pure analytics]
    A --> UI[KPIs, charts, Compare]
    A --> E[CSV / PDF export]
    A --> N["/api/narrative (server)"] --> G[Gemini] --> D[Draft, reviewed and accepted]
```

Data is held in memory in the browser. Filters feed pure calculation functions in `src/lib`, which every page, the PDF and the AI prompt share. There is no database and no login. The only server code is the narrative route, which exists to keep the API key secret. See [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Data model

```ts
type AcademicRecord = {
  studentId: string; class: string; subject: string;
  term: string; score: number; maxScore: number;
};
```

```csv
student_id,class,subject,term,score,max_score
ST001,JSS 1,Mathematics,First Term,64,100
```

## Calculation definitions

- **Percentage:** `score / maxScore × 100`, for each result.
- **Average score:** the mean of the result percentages.
- **Pass rate:** the share of **results** (not students) at or above 50%.
- **Students:** the number of distinct `studentId` values.
- **Difference:** `A − B` in percentage points (60% → 70% is +10 pp).
- **Term trend:** the change from the previous term, in percentage points.
- **Small sample:** fewer than 5 results. These are flagged as unreliable.

The full table is in [REFERENCE.md](docs/REFERENCE.md#calculation-definitions).

## CSV validation

Files must be `.csv`, at most 2 MB and at most 5,000 rows. Errors, such as missing columns, empty values, non-numeric scores, a score above `max_score`, or conflicting duplicates, block loading. Warnings, such as extra columns, exact duplicates or unusual term names, are shown, but the file can still be loaded. The full rule table is in [REFERENCE.md](docs/REFERENCE.md#csv-validation-rules).

## AI narratives and responsible use

- **Only aggregate figures are sent to Gemini**, never student IDs or scores. The page shows the exact JSON, and the server rejects any extra fields.
- **The prompt forbids causal claims**, requires caveats, and fixes how percentages and pass rates are described.
- **Every narrative is an editable draft.** It can only be accepted after the user ticks "I have checked the figures", and only accepted text goes into the PDF.
- **The API key stays on the server.** If Gemini is busy, the route retries, falls back to a lighter model, then shows a clear message.

## Sample data

The sample data is synthetic and fictional: 360 results for 30 students (JSS 1-3, 4 subjects, 3 terms). It comes from a seeded generator in `src/lib/data/sample.ts`, so it is identical every time. Patterns are built in on purpose: JSS 2 is the weakest class, Mathematics the hardest subject, and Basic Science improves each term.

## Testing

`npm test` runs 88 tests in 6 files, covering the calculations, CSV rules, exports, AI request handling and the API route. Gemini is mocked, so no key is needed. The results and the manual browser checklist are in [TESTING_EVIDENCE.md](docs/TESTING_EVIDENCE.md).

## Design system

"Ink and Amber": a warm paper background, indigo as the brand colour and a sparing amber accent, using the Plus Jakarta Sans font, with light and dark themes. The logo is `src/app/icon.svg` (favicon) and `src/components/layout/logo.tsx`. The tokens and contrast notes are in [REFERENCE.md](docs/REFERENCE.md#design-system).

## Limitations

- **In-memory only:** data and accepted narratives are lost on refresh.
- **No login and no rate limiting** on `/api/narrative`.
- **Per-result pass rate**, not per student.
- **The small-sample flag** appears on Compare, but not on the Dashboard.
- **The PDF** has tables with bars, not the dashboard charts, and its font covers Latin-1 only.
- **AI depends on Gemini** being available, and drafts can contain mistakes, which is why review is required.
- **Only tested with synthetic data.** No real student data has been used.

## Documentation

- [ARCHITECTURE.md](docs/ARCHITECTURE.md): structure, data flow and design decisions
- [REFERENCE.md](docs/REFERENCE.md): full tree, calculations, CSV rules, environment variables, design tokens
- [TESTING_EVIDENCE.md](docs/TESTING_EVIDENCE.md): test results and the manual checklist
- [DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md): demo walkthrough with the exact sample figures
- [AI_USE_REFLECTION.md](docs/AI_USE_REFLECTION.md): how AI tools were used, and the author's reflection
