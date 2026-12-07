# Testing evidence

The automated results below were recorded on 7 December 2026, on Windows 10 with Node 24.22.2 and npm 11.19.1. The manual browser checks in section 4 still have to be done and recorded by the author.

## 1. How to reproduce

```powershell
npm install
npm test          # Vitest, all unit tests
npx tsc --noEmit  # strict type check
npm run lint      # ESLint
npm run build     # production build
```

## 2. Automated results

| Check | Result |
| --- | --- |
| `npm test` | **88 tests passed in 6 files**, 0 failed |
| `npx tsc --noEmit` | No errors |
| `npm run lint` | No errors or warnings |
| `npm run build` | Compiled successfully. Routes `/`, `/compare`, `/export`, `/narratives`, `/upload` and `/icon.svg` are static; `/api/narrative` is dynamic. |

Tests per file:

| File | Tests | What it covers |
| --- | --- | --- |
| `tests/analytics.test.ts` | 16 | Percentage, averages, the pass mark boundary (50 passes, 49 fails), distinct students, empty input, the small-sample threshold, grouping, term order, term trend, filters, and the sample dataset's size and patterns |
| `tests/compare.test.ts` | 10 | A − B differences, sign flip, empty groups, the breakdown union, missing sides, term order, JSS 2 below JSS 1 in the sample, and `formatPoints` |
| `tests/csv.test.ts` | 27 | Valid parsing, header normalising, BOM, CRLF, quoted commas, blank lines and line numbers, every error and warning rule, the 5,000-row boundary, file checks (extension, 2 MB, empty), and the CSV round trip |
| `tests/export.test.ts` | 11 | CSV formula escaping, re-uploadable exports, file names, report data, `pdfSafe`, and the PDF's sections, encoding and empty state |
| `tests/ai.test.ts` | 20 | That only aggregates are sent, the strict schema, the prompt's rules, draft text, and the Gemini client with a fake `fetch` (header key, thought parts, retries, fallback model, errors) |
| `tests/narrative-route.test.ts` | 4 | The API route with Gemini mocked: success, smuggled records, invalid or oversized or empty requests, and the busy → 503 mapping |

The tests never call Gemini or need an API key.

## 3. Checks performed outside the unit tests

All of these were run against a production build (`npm run build` and `next start`):

| Check | Method | Result |
| --- | --- | --- |
| Compare page renders the default comparison | `curl` of `/compare` | JSS 1 vs JSS 2 by subject, every difference positive |
| Upload page renders | `curl` of `/upload` | "Currently using" line, drop zone, template button and column list present |
| Export page renders | `curl` of `/export` | 360 results, CSV and PDF buttons present |
| jsPDF is not in the initial page bundle | Searched build chunks, compared with `/export` HTML | The jsPDF chunk is loaded lazily |
| PDF content | Generated from the sample data and inspected the PDF text | One A4 page. KPIs 30 / 63.6% / 91.1% / 360. Subject, class and term tables present. No garbled text. |
| API key not exposed | Searched `.next/static` for the key value after the build | Not found |
| Gemini key valid | `GET /v1beta/models` with the key | HTTP 200 |
| Live narrative | `POST /api/narrative` with the sample statistics | HTTP 200. The narrative's figures matched the dashboard, it made no causal claims, and it included the caveat. Written by the fallback model `gemini-flash-lite-latest` while `gemini-3.8-flash` returned 503 "high demand". |
| Busy handling | The same request while Gemini was overloaded | HTTP 503 with the friendly message after about 41 s. Details appeared only in the server log. |
| Design: icon, theme script, tokens | `curl` of `/`, `/icon.svg` and the CSS | `<link rel="icon" href="/icon.svg…">`, `favicon.ico` 404, the theme script in `<head>`, the new tokens and the Plus Jakarta Sans font variable in the CSS |
| Colour contrast | Computed WCAG ratios for the token pairs | All required pairs ≥ 4.5:1 in both themes, after two small token adjustments (see [REFERENCE.md](REFERENCE.md#design-system)) |

## 4. Manual browser checks (to be completed by the author)

These need a real browser and were **not** done by the AI assistant, which had no working browser tool in these sessions. Run `npm run dev`, open `http://localhost:3000`, and record each result.

| # | Steps | Expected | Result |
| --- | --- | --- | --- |
| 1 | Open the Dashboard | KPIs 30 / 63.6% / 91.1% / 360. The Average score card is amber-tinted. Two charts are shown. | |
| 2 | Set Class = JSS 2 | KPIs and charts update. Results = 120. | |
| 3 | Compare: Class, JSS 1 vs JSS 2, break down by subject | Positive differences. Swap flips their signs. | |
| 4 | Compare by Term, then pick Group B = Group A | B cannot equal A (the option is disabled) | |
| 5 | Upload: download "Sample data", upload it again | 0 errors, 0 warnings. Load works, and the sidebar shows the file name. | |
| 6 | Edit the CSV: empty one `class`, set one score to 120, upload | Two errors with the right lines and columns. Load is not offered. | |
| 7 | Export: download CSV and PDF | Files named like `results-all-YYYY-MM-DD.csv`. The PDF opens and fits on one page. | |
| 8 | Narratives: Generate draft | A draft appears, or the "busy" message if Gemini is overloaded | |
| 9 | Edit the draft, tick the box, Accept, then download the PDF from Export | The PDF has a "Narrative" section | |
| 10 | Change a filter on Narratives | The draft is marked as written for other filters and cannot be accepted | |
| 11 | Theme toggle (sidebar footer), then reload | Dark theme, kept after reload, with no light flash | |
| 12 | Window narrower than 768 px | Mobile header with the logo, the menu opens a sheet, cards stack | |
| 13 | Keyboard only (Tab) | A visible focus ring on links, buttons, selects and the upload area | |
| 14 | Browser tab | The indigo bar-chart icon is shown | |
