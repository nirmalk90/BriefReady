# BriefReady · Round 2 submission

**CodeAstra India 2026 · Team CoderX · The Build**

**Build window** 5 December 2026, 10:00 IST through 8 December 2026, 10:00 IST.

| Submission item     | Details                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Working site        | [Public judging workspace](https://briefready-coderx.orangerabbit32.chatgpt.site/review) · [Health endpoint](https://briefready-coderx.orangerabbit32.chatgpt.site/api/health) |
| Source code         | [GitHub repository](https://github.com/nirmalk90/BriefReady)                                                                                                                   |
| Local demonstration | Run `npm ci`, `npm run build` and `npm start`. Open `http://localhost:3001`                                                                                                    |
| Participants        | [Add actual participant names and personal contributions before submitting]                                                                                                    |

## Problem and delivered solution

Freelancers and small teams need an agreed scope before they can estimate an incomplete client request. BriefReady accepts one message, preserves its wording and classifies explicit details, ambiguous wording and absent decisions. Selecting a citation highlights the corresponding text. An editable brief, grounded deliverables and prioritised questions give the reviewer material to take back to the client.

## Judge walkthrough

1. Choose **Try a Sample Request** or enter a new request. Select **Analyze Request**.
2. Inspect the score breakdown and categories. Open **Requirements** and select a source quotation. Missing findings have no source quotation.
3. In **Project Brief**, edit a section and copy it. In **Deliverables**, track a verified item or add a user-labelled one.
4. Edit a client question, select the questions to include and copy the client-ready message. Export the entire edited review as Markdown or text, or print it. Reset the session.

## Technical implementation

The React/TypeScript workspace talks to a validated, anonymous HTTP API. Provider adapters request structured extraction. Deterministic code verifies exact text positions, handles common conditions and exclusions and recomputes dependent outputs. Questionnaire ranking and readiness calculations are inspectable. The system operates without permanent project storage. The fallback analyses new text during a provider failure and explicitly labels its output. [Architecture](architecture.md) · [AI processing](ai-pipeline.md)

## Progress against the Round 1 proposal

| Round 1 plan                                                                | Round 2 delivery or change                                                                                                                                      |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paste, inspect, resolve, edit and copy                                      | Implemented as one responsive workspace, with six samples and five review sections                                                                              |
| Stronger evidence verification                                              | Exact spans, contextual qualifiers, exclusions, numeric safeguards, conflict checks and checklist provenance tests                                              |
| Better clarification questions                                              | Contextual categories, impact ordering, deduplication, editable questions and a selectable client message                                                       |
| Resilient, accessible flow                                                  | Browser-tested recovery and clipboard denial, keyboard controls and a labelled rule-based fallback. The plan originally described a manual checklist on failure |
| One provider and `/api/review`, 8,000-character initial cap, five questions | Two interchangeable adapters, `/api/analyze`, a configurable 15,000-character default cap, and up to eight prioritised questions                                |
| Interviews and evaluation with two reviewers                                | 25 synthetic annotated regression cases were run. Human interviews, independent review and measured user impact remain open                                     |

## Verification and limitations

The production build succeeded. The run passed 33 unit/integration tests, eight local desktop/mobile browser tests, eight signed-out browser tests on the public release and 25 annotated fallback scenarios. The deployed release used the rule-based fallback. The evaluation checked 73 source spans and 29 checklist items. The team should review output for mixed-language messages, unusual deliverables and multi-phase projects. A source match establishes where a phrase occurred. It cannot establish the client's intended meaning in every case. [Testing report](testing-report.md)

## Three Round 3 improvements

1. Link client answers to unresolved questions and verify their evidence.
2. Compare request revisions and explain scope changes with paired quotations.
3. Propose measurable acceptance criteria and require user approval before including them in scope.

See the demonstration plan for each improvement. [Round 3 roadmap](round3-roadmap.md)

## Round 2 readiness checklist

- [x] Public website, anonymous backend and public source repository verified.
- [x] Custom input, confirmed/unclear/missing findings, exact source highlighting and unresolved brief fields verified.
- [x] Brief editing, checklist tracking, prioritised questions, copying, Markdown/text export, print-to-PDF and reset implemented.
- [x] Desktop and mobile workflows, provider-failure recovery, production build, documentation and three Round 3 proposals verified.
- [ ] Live model verification awaits provider project selection, a server-side key and model configuration.
- [ ] Team members must add actual names and individual contributions.

## Submission record

Significant AI assistance covered engineering, tests and drafting. Upstream libraries and services are listed in the disclosure. The team must add verified individual contributions and any actual human feedback before its official hand-in. [Contributions](contributions.md) · [AI assistance](ai-assistance-disclosure.md)
