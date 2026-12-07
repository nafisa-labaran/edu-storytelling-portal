# AI use reflection

This document records how an AI coding assistant was used to build the project, and what was checked by hand.

- **Sections 1 to 4** are a factual log of the assistant-supported sessions, written from what actually happened.
- **Section 5** is for the author's own reflection. It is deliberately left for the author to write: the assistant cannot honestly state the author's views or what the author learned.

## 1. Tools and scope

- **Assistant:** Claude Code (an AI coding assistant running in the terminal, with access to the project folder and a shell).
- **Logged here:** Phases 4 to 7 (Cohort Comparison, CSV Upload, Export Centre, AI Narratives, the design system and the documentation), plus the README audit of Phases 1 to 3. Phases 1 to 3 were already in the repository when this log starts.
- **Way of working:** the author set the scope and the order of each phase, wrote the requirements (the README requirements, the design brief) and approved each step ("proceed", "go ahead"). The assistant proposed plans, wrote the code and tests, ran the checks and reported results.
- **Product AI:** separately, the *application itself* uses Google Gemini for narratives. That is covered in the README under "AI narratives and responsible use".

## 2. Decisions made by the author

- The phase order: Compare (recommended by the assistant, chosen by the author), then Upload, Export, Narratives, and finally the design and documentation.
- The README content and quality rules, applied after every phase.
- The full "Ink and Amber" design specification: tokens, font, logo, component rules and the accessibility check.
- Providing the Gemini API key and choosing the model `gemini-3.8-flash`.

## 3. Problems found during development, and how they were caught

| Problem | How it was caught | Fix |
| --- | --- | --- |
| Zod 4 reported an empty `max_score` twice, because object refinements still run after a field fails | A unit test expected 3 errors and got 4 | Range checks moved out of the schema, so they run only on valid rows |
| The PDF's built-in fonts garble characters such as "−" and "—" | Probed jsPDF's output before writing the report | `pdfSafe()` maps them to ASCII, and a test checks the PDF has no UTF-16 text |
| `vi.mock` is hoisted to the whole test file, which broke the Gemini client tests | 11 failing tests | Route tests moved to their own file |
| `mockRejectedValue` creates its rejected promise straight away in this Vitest version | A test failed although the route was correct, and a direct check proved this | Used a lazy `mockImplementation` instead |
| A script edit by the assistant put a literal line break inside a regular expression | Noticed by reading the file back | Fixed by hand |
| A plain string was exported from a `"use client"` file into a server component, so it would have become a client reference | Spotted in review before the build | Moved into a separate non-client module (`theme-script.ts`) |
| The key file was saved as `env.local`, without the dot: not loaded by Next.js and **not ignored by git** | Checked the file before testing the key | Renamed to `.env.local`, confirmed ignored |
| Gemini returned HTTP 503 "high demand" for long periods | Live tests | Retries, then a fallback model, plus a friendly message |
| The live narrative wrote "63.6" without `%` | Reading the real output | One rule added to the prompt (not yet re-tested live) |
| Some token pairs were below WCAG contrast (muted text on the sidebar, amber chart bars, 50% focus rings) | Computed contrast ratios | Two tokens adjusted slightly, and focus rings made solid |
| The demo script first described a Compare result loosely | Checked against the code | Rewritten with the exact figure (−3.0 pp) |

## 4. How the AI's output was verified

- **Automated:** 88 unit tests, the strict TypeScript check, ESLint and production builds after each phase. See [TESTING_EVIDENCE.md](TESTING_EVIDENCE.md).
- **Running app:** HTML of the production build fetched with `curl`, the PDF text inspected, the built browser files searched for the API key, and a live Gemini request through the app's own route.
- **Documentation:** every README path checked against the real file tree after each phase, and figures in the docs recomputed from the code.
- **Not verified by the assistant:** anything that needs looking at a screen (layout, colours, charts, interactions). The browser tool did not connect, and PDF rendering was not installed. These checks are listed for the author in TESTING_EVIDENCE.md, section 4.

## 5. Author's reflection (to be written by the author)

Answer these in your own words. Be specific: examples carry more weight than general statements.

1. **Which parts did you understand well enough to rebuild without AI?** Which parts do you still need to study (for example the Zod schemas, the Gemini client, the theme script)?
2. **Where did you change or reject the AI's suggestions, and why?**
3. **What did you check yourself, and how?** (See the manual checklist in TESTING_EVIDENCE.md.)
4. **What did the AI get wrong or nearly get wrong** (section 3), and what does that teach you about reviewing AI-written code?
5. **Responsible use:** how does the app protect student privacy and avoid misleading AI text? Is that enough for real school data? What would you add?
6. **What would you do differently** next time?
