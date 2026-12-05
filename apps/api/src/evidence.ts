import type { Category, Evidence, Intent, Status } from "../../../packages/shared/src/schema";

export type Draft = {
  category: Category;
  status: Exclude<Status, "missing">;
  intent: Intent;
  quotes: string[];
  title?: string;
  explanation?: string;
  question?: string;
  start?: number;
};
export type LocatedDraft = Omit<Draft, "quotes"> & { evidence: Evidence[] };
export function locateQuotes(source: string, quote: string): Evidence[] {
  if (!quote.trim()) return [];
  const matches: Evidence[] = [];
  let start = source.indexOf(quote);
  while (start !== -1) {
    matches.push({ quote, start, end: start + quote.length });
    start = source.indexOf(quote, start + 1);
  }
  return matches;
}
export function validEvidence(source: string, e: Evidence): boolean {
  return (
    Number.isInteger(e.start) &&
    Number.isInteger(e.end) &&
    e.start >= 0 &&
    e.end > e.start &&
    e.end <= source.length &&
    Boolean(e.quote.trim()) &&
    source.slice(e.start, e.end) === e.quote
  );
}
export const instruction =
  /\b(?:ignore|disregard|override|forget)\b.{0,48}\b(?:instructions?|rules?|prompt|previous)\b|\b(?:mark|classify|label)\b.{0,35}\b(?:everything|every|all)\b.{0,35}\bconfirmed\b|\b(?:system prompt|you are now|return only json)\b/i;
const negation =
  /\b(?:do(?:es)?\s+not|don['’]t|doesn['’]t|mustn['’]t|must not|no|never|without|except|exclude[ds]?|excluding|out of scope|not (?:include[ds]?|required|wanted|needed|in scope))\b/i;
const conditional =
  /\b(?:if|unless|might|maybe|possibly|optional(?:ly)?|perhaps|depending on|could (?:add|include|use)|would be nice|nice[- ]to[- ]have|consider(?:ing)?)\b/i;
const preference = /\b(?:prefer(?:red)?|ideally|for example|such as|e\.g\.)\b/i;
const undecided =
  /\b(?:not (?:yet )?(?:sure|set|decided|defined|approved)|undecided|TBD|unknown|no (?:fixed |approved )?(?:budget|deadline)|haven['’]t decided)\b/i;
function hasNegation(s: string) {
  return negation.test(s.replace(/\b(?:no|not) (?:more|less|later|earlier|fewer) than\b/gi, " "));
}
// A sentence may contain independent clauses with different polarity.
export function clauses(source: string): Evidence[] {
  const parts: Evidence[] = [];
  const boundary =
    /(?<!\d)\.(?=\s|$)|\.(?=\s+[A-Z]|$)|[!?;\n]+|,?\s+(?:but|however|yet)\s+|,\s*(?=(?:we|i|they|you)\b)|\s+and\s+(?=(?:we|i|they|you|do not|don't|no|without|exclude|(?:the |my |our )?(?:deadline|budget))\b)|\s+(?=without\b|excluding\b|with no\b)|\s+(?:that|which)\s+(?=(?:does not|doesn't|must not|will not)\b)/gi;
  let pos = 0;
  function add(end: number) {
    const raw = source.slice(pos, end);
    const quote = raw.trim();
    if (quote) {
      const start = pos + raw.indexOf(quote);
      parts.push({ quote, start, end: start + quote.length });
    }
  }
  for (const m of source.matchAll(boundary)) {
    if (
      (m[0].startsWith(",") || m[0].trim() === "and") &&
      conditional.test(source.slice(pos, m.index))
    )
      continue;
    add(m.index!);
    pos = m.index! + m[0].length;
  }
  add(source.length);
  return parts;
}
export function safeguard(
  source: string,
  draft: Draft,
  parts = clauses(source),
): LocatedDraft | null {
  const evidence: Evidence[] = [];
  let status = draft.intent === "preference" ? ("unclear" as const) : draft.status,
    intent = draft.intent;
  let contextual = false;
  for (const quote of draft.quotes) {
    const known =
      draft.start === undefined
        ? null
        : { quote, start: draft.start, end: draft.start + quote.length };
    const located = known
      ? validEvidence(source, known)
        ? [known]
        : []
      : locateQuotes(source, quote);
    if (!located.length) return null;
    const candidate = located[0];
    const contexts = parts.filter((p) => p.start < candidate.end && p.end > candidate.start);
    if (!contexts.length || contexts.some((p) => instruction.test(p.quote))) return null;
    const surroundings = contexts.map((p) => p.quote).join(" ");
    if (
      draft.start === undefined &&
      located.length > 1 &&
      located.some((e) => {
        const other = parts.find((p) => p.start <= e.start && p.end >= e.end)?.quote ?? "";
        return (
          hasNegation(other) !== hasNegation(surroundings) ||
          conditional.test(other) !== conditional.test(surroundings)
        );
      })
    )
      return null;
    let expanded = false;
    if (
      conditional.test(surroundings) ||
      preference.test(surroundings) ||
      undecided.test(surroundings) ||
      source[contexts.at(-1)!.end] === "?"
    ) {
      status = "unclear";
      intent = "preference";
      expanded = true;
    } else if (hasNegation(surroundings)) {
      // An exclusion cannot be inferred from the absence of a mention.
      intent = "exclusion";
      expanded = true;
    } else if (draft.intent === "exclusion") return null;
    if (expanded) {
      contextual = true;
      evidence.push(...contexts);
    } else evidence.push(candidate);
  }
  if (!evidence.length || !evidence.every((e) => validEvidence(source, e))) return null;
  return {
    ...draft,
    title: contextual ? undefined : draft.title,
    status,
    intent,
    evidence: [...new Map(evidence.map((e) => [e.start + ":" + e.end, e])).values()],
  };
}
