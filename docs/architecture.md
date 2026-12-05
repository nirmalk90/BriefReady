# Architecture

BriefReady processes one request at a time. The original string and server-generated findings form an immutable baseline in browser memory. The user works on a separate editable copy. Every successful analysis starts a new baseline.

```mermaid
flowchart LR
  A[React workspace] -->|POST /api/analyze| B[Same-origin API]
  B --> C[Validate origin, size, rate and input]
  C --> D[Provider extraction]
  C --> E[Deterministic extraction]
  D --> F[Schema and evidence checks]
  E --> F
  F --> G[Resolve conflicts and identify gaps]
  G --> H[Derive brief, checklist, questions and readiness]
  H --> A
  A --> I[Clipboard, text, Markdown or print]
```

| Path                       | Responsibility                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `apps/web/src`             | Landing page, request editor, source highlighting, status filters, structured editors and exports |
| `packages/shared/src`      | Public contract, input validation, sample messages and export formatting                          |
| `apps/api/src`             | Provider adapters, input-dependent rules, evidence verification, business logic and HTTP controls |
| `api/index.ts`             | Express entry point for Vercel                                                                    |
| `scripts/build-server.mjs` | Packages the Node service and the equivalent fetch-based Sites Worker                             |
| `tests`                    | Vitest unit and Supertest integration suites, labelled cases and Playwright browser journeys      |

## Two hosts, one analysis engine

Express serves the production UI and API from one Node process. Vite proxies development API calls to it. The hosted Worker uses the same HTTP handler and analysis code, with the built browser assets embedded at build time. Its entry point exports `fetch` for the Sites runtime. Neither deployment needs a database. The published site has no authentication dependency.

## Design decisions

- Server-generated IDs and UTF-16 positions tie findings to the original request. The client can slice that same string directly, including emoji and combining characters.
- Requirements, exclusions and dependencies have separate intents. Only verified, confirmed deliverable intents can seed a checklist.
- Model classification and question wording can contribute to the review. The server owns scores, IDs, confirmed text and linkage. A malformed model response can be retried once.
- A single previous editable snapshot supports undo. Users can restore the generated brief, inspect original citations and explicitly clear the whole session.
- Origins and provider configuration are server settings. A public health endpoint exposes the provider name and request length cap so the browser can explain processing before submission.
