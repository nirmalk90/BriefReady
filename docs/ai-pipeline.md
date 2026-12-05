# AI processing and evidence

## Extraction

The selected server adapter submits a bounded schema, analyst instructions and a separate JSON-encoded client message. The two adapters use Gemini `generateContent` and OpenAI Chat Completions with strict JSON Schema. The model name comes from the deployment environment. No model tools or external actions are available. [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [OpenAI structured output](https://developers.openai.com/api/docs/guides/structured-outputs)

A proposed finding contains its category, status, intent, exact quotes and a clarification question. Confirmed prose is extractive. IDs, timestamps, scores, offsets and checklist items are computed after server validation. Unsupported quotations are discarded. If all model findings fail verification, the pipeline treats the response as unusable.

## Verification

1. Find each exact, non-empty quotation in the unchanged request. Calculate its bounds and confirm the source slice matches.
2. Examine surrounding clauses for negation, uncertainty, conditions, examples, preferences and instructions directed at the model. Extend the quotation to show a relevant qualification. Reject ambiguous repeated matches when their contexts reverse the meaning.
3. Merge verified proposals with deterministic rules. Exact-source values preserve quantities and currencies. A conflict involving dates, budgets or opposing feature requests is returned for clarification.
4. Identify gaps from the applicable project profile. Online ordering can introduce payment or fulfilment questions. A portfolio does not automatically gain either.
5. Build the brief and checklist from verified facts. A missing field reads **To be confirmed**. Rank and deduplicate open questions, with at most eight in the initial review.

The user can mark a finding reviewed or edit its presentation. The original evidence stays available. An exact citation establishes textual provenance. Its interpretation can still need correction.

## Readiness and scope risks

Scope has weight 25, functionality 20, timeline 15, responsibilities 15, acceptance 10, budget 10 and technology 5. A wholly confirmed group earns its full weight. A partially defined or unclear group earns half. A wholly missing group earns zero. Groups outside the assessed profile are omitted from the denominator.

The displayed score is `round(100 × earned weight / applicable weight)`. The overview shows every group and contribution. High-priority decisions affect estimates, delivery or acceptance. Medium decisions tend to affect design, dependencies or handover. The risks remain visible independently of the score.

## Service failure

Each provider call has an abort timeout. A transient provider failure or unusable response permits one delayed retry. Non-transient provider errors skip the retry. With fallback enabled, an unavailable model produces a freshly calculated basic review of the submitted message. Without fallback the API returns a structured, retryable `503`.
