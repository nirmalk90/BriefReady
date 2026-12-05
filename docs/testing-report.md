# Round 2 verification

**Run date:** 5 December 2026, within the announced build window. The local production run used Windows, Node.js 26.14.0, React/Vite assets and Express. Playwright used Chromium with fresh desktop and Pixel 7 browser contexts.

| Check                              | Observed result                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript and production bundling | Passed. Produced static browser assets, the Node service and a server-backed Worker                                                   |
| Vitest and Supertest               | 33 tests passed in two suites                                                                                                         |
| Annotated fallback evaluation      | 25 of 25 cases met their specified expectations. 412 assertions, 180 findings, 73 source spans checked and 29 checklist items checked |
| Local browser journeys             | 8 passed, covering four journeys at both viewport sizes                                                                               |
| Public browser journeys            | 8 passed in 7.2 seconds on the public release. No account or authenticated browser state was used                                     |
| Quality and dependency checks      | ESLint, Prettier and TypeScript passed. The production dependency audit reported zero known vulnerabilities                           |
| Live provider                      | Pending a configured provider project, key and model. Provider transport and failure handling were exercised with test doubles        |

The public landing page and health API returned HTTP 200. A custom request to create a directory of local sculptors and include geofencing produced both deliverables, preserved the two alternative budgets as unclear and returned matching source offsets. The verified deployment used rule-based mode. [Public site](https://briefready-coderx.orangerabbit32.chatgpt.site) · [Health endpoint](https://briefready-coderx.orangerabbit32.chatgpt.site/api/health)

## What the tests exercise

- Exact quotations, Unicode offsets, overlapping occurrences, invalid bounds, fabricated quotes, contradictory polarity and conditional language. Tests cover numeric limits, erroneous calendar dates and client-owned inputs.
- All six mandatory acceptance cases. The annotated set also covers mobile, marketing, inventory, college, design, non-project text, multiple deliverables, multiline input and an instruction embedded in a request.
- Validated API responses, structured Gemini and OpenAI payloads, retry recovery, malformed outputs, unsupported evidence, unavailable service, errors, body limits, exact-origin CORS and rate limiting.
- Anonymous navigation, actual clipboard paste, analysis, source highlighting, brief and question edits, checklist tracking, client-ready copying, Markdown download and full reset. A separate scenario recovers from an interrupted API request. Another verifies clipboard-denial guidance, keyboard submission and safe rendering of client markup.
- The print check renders a PDF, verifies its signature and checks the visible report headings. Real screenshots were captured from the public application on desktop and mobile. [Landing](screenshots/landing.png) · [Evidence](screenshots/evidence.png) · [Mobile](screenshots/mobile.png)

The browser run initially uncovered an ambiguous form-label lookup for a question editor. Separate label and control IDs resolved it. The full desktop and mobile workflow passed on rerun.

## Interpreting the evaluation

Each synthetic case specifies expected confirmed source fragments, unclear fragments and important missing categories. Selected cases also prohibit excluded features from the checklist. The runner verifies citation slices and checklist provenance for the full returned review. These are selective regression assertions. They do not measure population-level accuracy, comprehensive precision or recall, or human usability. No participant interviews or independent dual-reviewer labels have been recorded. [Cases](../tests/evaluation/cases.ts) · [Evaluation runner](../tests/evaluation/run.ts)
