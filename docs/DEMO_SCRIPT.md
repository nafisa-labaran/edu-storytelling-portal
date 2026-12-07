# Demo script

This is a walkthrough of about 8 to 10 minutes, using the built-in fictional data. The figures below come from the sample dataset and are the same every time, because the generator is seeded.

## Before the demo

1. `npm run dev`, then open `http://localhost:3000`, or use the live site at https://edu-storytelling-portal.vercel.app/ (AI Narratives there needs `GEMINI_API_KEY` set in Vercel). Use the light theme.
2. For the AI step, `.env.local` must contain a working `GEMINI_API_KEY`. Gemini is sometimes busy. If so, show the friendly "busy" message and explain the retries and the fallback model.
3. Keep `sample-results.csv` ready (Upload page → "Sample data") and a copy with two deliberate errors: an empty `class` and a score of 120 out of 100.

## 1. The problem (30 s)

"School administrators have result spreadsheets but little time to analyse them. This portal turns results into figures, comparisons and a plain-English draft summary. Everything runs in the browser, and no real student data is used."

## 2. Dashboard (1.5 min)

- Point out the four KPIs: **30 students, 63.6% average, 91.1% pass rate, 360 results**. The highlighted card is the key figure.
- Explain the definitions: scores become percentages first, and the **pass rate counts results at or above 50%, not students**.
- Bar chart: Mathematics is lowest (58.0%) and Basic Science highest (66.9%).
- Trend chart: the average rises from 62.0% to 63.4% to 65.4%. The dashed line is the pass rate.
- Set **Class = JSS 2**: the results drop to 120 and the average to 56.5%. Clear the filter.

## 3. Compare (1.5 min)

- The default is JSS 1 vs JSS 2 by subject. The difference card shows **+12.2 percentage points** for the average (68.7% − 56.5%).
- "Differences are in percentage points, not percent." Click swap: the signs flip.
- Change "Compare by" to Term (First Term vs Second Term) and break down by subject. Basic Science shows the largest difference, **−3.0 pp**, meaning it was 3.0 points higher in Second Term. The other subjects show −0.7 to −1.2 pp.
- Mention the **Small sample** badge: it appears when a group has fewer than 5 results.

## 4. Upload (1.5 min)

- Upload the file with errors. The report lists **errors with line and column**, and Load is not offered: "All-or-nothing, so bad rows can't quietly change the figures."
- Upload the clean `sample-results.csv`: 0 problems, a preview and counts. Click **Load**. The sidebar footer now shows the file name.
- "The file is checked in the browser and never sent to a server."

## 5. AI Narratives (2 min)

- Open "See exactly what will be sent to the AI": only averages, pass rates and counts. **No student IDs or scores.**
- Click **Generate draft**. While it runs, explain that the key stays on the server, the prompt forbids causal claims, and caveats are required.
- Read one finding aloud and check it against the dashboard.
- Edit a sentence. The review tick clears. Tick it again and click **Accept**.
- "The AI writes a draft; a person checks and owns the final text."

## 6. Export (1 min)

- Download the **CSV** (same format as upload, with formula escaping) and the **PDF**.
- Open the PDF: the key figures, the accepted narrative marked as AI-assisted and reviewed, tables with bars, the term trend, and how to read it.

## 7. Design and close (30 s)

- Toggle the dark theme in the sidebar footer, then switch back.
- Close: "Pure, tested calculations: 88 automated tests. One secret-keeping server route. Human review of every AI text. Limitations: no persistence, no login, per-result pass rate, no charts in the PDF."

## Likely questions

| Question | Short answer |
| --- | --- |
| Why per-result pass rate? | It is simple and matches one record. A per-student measure would need a definition, such as "passed all subjects". It is listed as future work. |
| Could the AI see student data? | No. Only aggregates are sent, and the server rejects any request with extra fields. |
| What if the AI is wrong? | Accepting requires a review tick, and the prompt forbids causes and requires caveats. |
| Why no database? | It isn't needed for the brief. It avoids storing personal data. |
| What happens if Gemini is down? | The app retries, tries a lighter model, then shows a clear message. Everything else works without AI. |
