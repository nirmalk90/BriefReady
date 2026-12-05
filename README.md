# BriefReady

**Turn vague requests into clear project briefs.** Built for CodeAstra India 2026, Round 2, by Team CoderX with significant AI assistance.

Freelancers and small teams often have to estimate work from a message that leaves out pages, content, a deadline or the definition of done. BriefReady identifies what the client said, keeps unresolved decisions visible and prepares questions to send back. A single request can be reviewed without an account.

**Public judging links** · [Open BriefReady](https://briefready-coderx.orangerabbit32.chatgpt.site) · [Review a sample](https://briefready-coderx.orangerabbit32.chatgpt.site/review?sample=bakery) · [API health](https://briefready-coderx.orangerabbit32.chatgpt.site/api/health)

![BriefReady landing page with an interactive bakery review](docs/screenshots/landing.png)

## Try the workflow

1. Open the review workspace. Paste a message or choose one of six samples.
2. Select **Analyze Request**. Review confirmed requirements, unclear wording and missing decisions alongside the original message.
3. Select a quotation to highlight its exact source. Inspect the readiness calculation and scope risks.
4. Edit the brief, checklist or client questions. Copy a section or the whole review, download text or Markdown, or use the print dialog to save a PDF. Reset clears the session.

![A verified online-ordering quotation highlighted in the original request](docs/screenshots/evidence.png)

## Architecture and stack

```mermaid
flowchart LR
  UI[React and Vite] --> API[Express or hosted fetch handler]
  API --> VALID[Zod input checks]
  VALID --> EXTRACT[Gemini or OpenAI adapter]
  VALID --> RULES[Rule-based extractor]
  EXTRACT --> VERIFY[Schema, quotation and meaning checks]
  RULES --> VERIFY
  VERIFY --> REVIEW[Brief, checklist, questions, risks and readiness]
  REVIEW --> UI
```

TypeScript spans all three layers. Tailwind, accessible native controls, Lucide and self-hosted Inter provide the interface. Express and Helmet support the Node service. The same analysis engine also runs as a fetch-based Worker. The application has no database. [Architecture and repository map](docs/architecture.md)

## Local setup

Requires Node.js 22.12 or newer and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open [the development site](http://localhost:5173). The API runs on port 3001. The default configuration works in rule-based mode. To run the compiled application:

```sh
npm run build
npm start
```

Open [the production build locally](http://localhost:3001). Stop the development process before starting another process on that port.

## Provider configuration

Copy `.env.example` to the ignored `.env` file at the repository root. On PowerShell use `Copy-Item .env.example .env`. Select a structured-output-capable model enabled in your provider project. Set the corresponding key in the local environment or host secret settings. Restart the service after changing configuration.

| Variable                            | Meaning / default                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `AI_PROVIDER`                       | `gemini` or `openai`                                                                       |
| `AI_MODEL`                          | Exact provider model ID. No baked-in model default                                         |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` | Server-side key for the selected provider                                                  |
| `ENABLE_RULE_BASED_FALLBACK`        | `true`. If disabled, a configured key and model are required at startup                    |
| `AI_TIMEOUT_MS`                     | Per-attempt timeout, default 15,000 ms. One transient retry                                |
| `MAX_REQUEST_LENGTH`                | Default 15,000 characters                                                                  |
| `RATE_LIMIT_PER_MINUTE`             | Default 24 analysis requests per client, per running instance                              |
| `ALLOWED_ORIGINS`                   | Optional comma-separated exact additional origins. Same-origin requests work automatically |
| `PORT` / `NODE_ENV`                 | Node listener port, default 3001, and hosting environment                                  |

The frontend uses relative `/api` paths. No frontend environment variables or browser provider credentials are needed. The health endpoint reports the selected provider or basic-rule mode. [API contract](docs/api-reference.md) · [AI pipeline](docs/ai-pipeline.md)

## Tests

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run evaluate
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite starts a separate production server on port 3187. Set `E2E_BASE_URL` to run it against an existing deployment. The ordinary evaluation exercises the deterministic fallback on 25 labelled messages. For a live-provider evaluation, load the server credentials into the process and run `node --env-file=.env --import tsx tests/evaluation/run.ts --ai`. It reports provider fallbacks separately and exits unsuccessfully if any live case used one. [Test report](docs/testing-report.md)

## Deployment

The repository includes a Vercel configuration for the Vite frontend and the Express function at `api/index.ts`.

1. Import the repository into Vercel. Use the repository root as the project directory, the **Other** preset and Node.js 22.x or newer.
2. Use `npm ci` for installation, `npm run build` to build and `dist/client` for output. The checked-in rewrites send `/review` to the SPA and `/api/*` to Express.
3. Add the selected provider, model and key as Production environment variables. Use `ENABLE_RULE_BASED_FALLBACK=true`. The single-origin deployment needs no additional allowed origin. Keep the two provider attempts inside the configured 60-second function duration.
4. Deploy to production with public access. Open `/api/health` in a signed-out browser. Analyze a new message, select a quotation, edit the brief and copy it. Confirm the actual mode banner before claiming AI verification.

Alternatively, a Node web service can run the complete application with build command `npm ci && npm run build` and start command `npm start`. It reads the host-supplied `PORT`. The Sites build uses `dist/server/index.js` and the public audience selected by the site owner. [Vercel Express hosting](https://vercel.com/docs/frameworks/backend/express)

## Privacy, limitations and next round

Requests are processed on the server. AI mode can send text to the named provider under its own data-handling terms. BriefReady does not persist requests by default. The application has no raw-request logging or analytics. The client should omit secrets and sensitive personal information. [Privacy and security](docs/privacy-security.md)

English extraction and semantic checks are conservative. The fallback recognises a bounded vocabulary. Unfamiliar wording, multi-phase estimates and mixed-language requests need human review. Readiness measures how completely the applicable decisions are specified. The automated checks do not establish general model accuracy or real-world time savings.

Round 3 reserves a client-answer clarification loop, scope comparison between revisions and proposed acceptance criteria. [Round 3 roadmap](docs/round3-roadmap.md)

The submission packet includes the original-plan comparison, verified public test results and open participant fields. [Round 2 PDF](docs/BriefReady-Round-2.pdf) [Round 2 submission](docs/round2-submission.md) · [Contributions](docs/contributions.md) · [AI assistance disclosure](docs/ai-assistance-disclosure.md)
