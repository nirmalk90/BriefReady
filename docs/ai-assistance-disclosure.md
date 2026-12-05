# AI assistance and reused components

OpenAI Codex assisted with interpreting the organiser’s problem statement and the team’s Round 1 proposal, implementing the TypeScript application, designing the interface, writing analysis rules and prompts, preparing the evaluation fixtures, running tests, debugging and drafting submission materials. The team should review the implementation and record its own contributions separately.

The runtime optionally calls OpenAI or Google Gemini for structured extraction. Its model ID is configurable. The rule-based classifier, evidence checks, derived brief and browser edits run as ordinary application code.

| Component or service                               | Use                                                                    |
| -------------------------------------------------- | ---------------------------------------------------------------------- |
| React, Vite, TypeScript, Tailwind and Lucide       | Interface, build tooling, styling and icons                            |
| Inter via Fontsource                               | Self-hosted typeface                                                   |
| Express, Helmet and Zod                            | Node HTTP service, HTTP headers and shared validation                  |
| Vitest, Supertest, Playwright, ESLint and Prettier | Verification and code quality                                          |
| esbuild, tsx and concurrently                      | Worker and Node packaging and local development                        |
| OpenAI Developers, GitHub and Sites                | Optional provider setup, source distribution and hosted-build workflow |

The UI, source-verification logic and review workflow were authored for this build. The samples and evaluation cases are synthetic. No customer data, trained model, purchased template or third-party product artwork is included. The dependency lockfile records exact installed releases. Upstream packages and the self-hosted font retain their respective licences.
