import {
  analysisSchema,
  type AnalysisResult,
  type Category,
  type Requirement,
  type Priority,
  type Status,
  unresolved,
} from "../../../packages/shared/src/schema";
import { catalogue, nameOf, projectProfiles, weights, type Profile } from "./catalogue";
import { clauses, safeguard, type Draft, type LocatedDraft } from "./evidence";
import { extractRules } from "./rules";
import {
  modelSchema,
  providerCall,
  ProviderFailure,
  type ModelOutput,
  type ProviderCall,
} from "./providers";
import type { Config } from "./config";

const rank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const byImpact = (a: Requirement, b: Requirement) =>
  rank[a.priority] - rank[b.priority] ||
  Number(a.status === "missing") - Number(b.status === "missing");
const unique = <T>(items: T[]) => [...new Set(items)];
const copyQuote = (f: LocatedDraft) => unique(f.evidence.map((e) => e.quote)).join(" / ");
const specificAnchors: Partial<Record<Category, RegExp>> = {
  budget:
    /\b(?:budget|cost|price|spend|money|rupees|dollars|INR|USD|afford\w*|estimat\w*)\b|[₹$£€]/i,
  timeline:
    /\b(?:days?|weeks?|months?|deadline|ASAP|soon|tomorrow|date|quickly|ready|by|launch|due|live|deliver\w*)\b|\d/i,
  payments: /\b(?:pay\w*|stripe|cash|cards?|checkout|bank transfer)\b/i,
  hosting: /\b(?:host\w*|domain|deploy\w*|server|publish\w*)\b/i,
  pages: /\bpages?\b/i,
};
function modelDrafts(source: string, model: ModelOutput): Draft[] {
  const parts = clauses(source);
  return model.findings.flatMap((f) => {
    if (f.status === "missing" || !f.quotes.length) return [];
    const located = f.quotes.map((q) => source.indexOf(q));
    if (located.some((i) => i < 0)) return [];
    const surrounding = located
      .map((i) => parts.find((p) => i >= p.start && i < p.end)?.quote ?? "")
      .join(" ");
    if (specificAnchors[f.category] && !specificAnchors[f.category]!.test(surrounding)) return [];
    const allowedOutput = ["scope", "features", "assets", "payments", "channels"].includes(
      f.category,
    );
    const clientInput =
      /\b(?:I|we|the client)(?:['’]ll| will| shall)\s+(?:provide|supply|send)\b/i.test(surrounding);
    if (
      f.intent === "deliverable" &&
      !clientInput &&
      allowedOutput &&
      !/\b(?:build|create|need|want|require\w*|must|should|add|include|implement|deliver|support|allow|enable|produce|develop|design|exclude|without|do not|don['’]t)\b/i.test(
        surrounding,
      )
    )
      return [];
    const intent = clientInput
      ? "dependency"
      : f.intent === "deliverable" && !allowedOutput
        ? "constraint"
        : f.intent;
    return [
      {
        ...f,
        status: f.status,
        intent,
        question: f.status === "unclear" && f.question.endsWith("?") ? f.question : undefined,
      },
    ];
  });
}
function resolveConflicts(facts: LocatedDraft[]): LocatedDraft[] {
  // Competing deadlines/budgets without named phases are left for the client to reconcile.
  let result = [...facts];
  for (const category of ["timeline", "budget"] as const) {
    const items = result.filter((f) => f.category === category);
    const evidence = [
      ...new Map(items.flatMap((i) => i.evidence).map((e) => [e.start, e])).values(),
    ];
    const values = unique(evidence.map((e) => e.quote.toLowerCase()));
    const specific =
      category === "budget" ? /[₹$£€]|\d/ : /\d|\b(?:tomorrow|next|one|two|three|four|five|six)\b/i;
    if (values.filter((v) => specific.test(v)).length < 2) continue;
    result = result.filter((f) => f.category !== category);
    result.push({
      category,
      status: "unclear",
      intent: "constraint",
      evidence,
      title: `Conflicting ${nameOf(category).toLowerCase()} details`,
      explanation:
        "The request gives multiple targets. Confirm whether they describe separate milestones or one final commitment.",
      question:
        category === "timeline"
          ? "Which of the stated timelines applies to the final delivery?"
          : "Which stated amount is the approved budget, and what does it cover?",
    });
  }
  // The same functionality both requested and excluded cannot enter the checklist.
  for (const positive of [...result].filter(
    (f) => f.status === "confirmed" && f.intent === "deliverable",
  )) {
    const negative = result.find(
      (f) =>
        f.intent === "exclusion" &&
        f.category === positive.category &&
        positive.evidence.some((a) =>
          f.evidence.some((b) => b.quote.toLowerCase().includes(a.quote.toLowerCase())),
        ),
    );
    if (!negative) continue;
    result = result.filter((f) => f !== positive && f !== negative);
    result.push({
      ...positive,
      status: "unclear",
      intent: "constraint",
      title: "Conflicting scope",
      evidence: [...positive.evidence, ...negative.evidence],
      explanation: "The request both includes and excludes this work.",
      question: `Should “${positive.evidence[0].quote}” be included in the agreed scope?`,
    });
  }
  return result;
}
export function readiness(requirements: Requirement[]): AnalysisResult["readiness"] {
  const assessedCategories = Object.entries(weights).flatMap(([label, weight]) => {
    const group = requirements.filter((r) => catalogue[r.category].group === label);
    if (!group.length) return [];
    const completion = group.every((r) => r.status === "confirmed")
      ? 1
      : group.every((r) => r.status === "missing")
        ? 0
        : 0.5;
    return [{ label, weight, completion }];
  });
  const total = assessedCategories.reduce((a, c) => a + c.weight, 0);
  const score = total
    ? Math.round(
        (100 * assessedCategories.reduce((a, c) => a + c.weight * c.completion, 0)) / total,
      )
    : 0;
  return {
    score,
    assessedCategories,
    explanation:
      "Each applicable category earns its weight when fully defined, half when partial or unclear, and zero when missing. The score is the earned share of applicable weight.",
  };
}
function buildBrief(requirements: Requirement[], profile: Profile): AnalysisResult["brief"] {
  const fields: AnalysisResult["brief"] = [];
  function append(label: string, items: Requirement[], open = false) {
    const confirmed = items.filter((r) => r.status === "confirmed");
    const pending = items.filter((r) => r.status !== "confirmed");
    const values = open
      ? pending.map((r) => nameOf(r.category) + ": " + unresolved)
      : confirmed.map((r) => r.description);
    if (!open && pending.length && confirmed.length) values.push(unresolved);
    const status: Status = pending.length ? "unclear" : confirmed.length ? "confirmed" : "missing";
    fields.push({
      id: "b" + (fields.length + 1),
      label,
      value: unique(values).join("\n") || unresolved,
      status,
      requirementIds: items.map((r) => r.id),
    });
  }
  const included = requirements.filter((r) => r.intent !== "exclusion");
  append(
    "Project overview",
    included.filter((r) => r.category === "scope"),
  );
  const order: Category[] = [
    "objective",
    "audience",
    "pages",
    "features",
    "assets",
    "channels",
    "design",
    "performance",
    "technology",
    "platforms",
    "data",
    "payments",
    "fulfilment",
    "timeline",
    "budget",
    "content",
    "team",
    "acceptance",
    "hosting",
    "support",
  ];
  for (const c of order) {
    const items = included.filter((r) => r.category === c);
    if (items.length || (c === "objective" && profile !== "general")) append(nameOf(c), items);
  }
  const outputs = included.filter((r) => r.status === "confirmed" && r.intent === "deliverable");
  if (outputs.length) append("Deliverables", outputs);
  const exclusions = requirements.filter((r) => r.intent === "exclusion");
  if (exclusions.length) append("Out of scope", exclusions);
  const pending = requirements.filter((r) => r.status !== "confirmed");
  if (pending.length) append("Outstanding decisions", pending, true);
  return fields;
}
export function assemble(
  source: string,
  model?: ModelOutput,
  provider: AnalysisResult["provider"] = null,
): AnalysisResult {
  const { drafts, profile, relevant } = extractRules(source);
  const parts = clauses(source);
  const verifiedAI = model
    ? modelDrafts(source, model)
        .map((d) => safeguard(source, d, parts))
        .filter((f) => f !== null)
    : [];
  if (model && !verifiedAI.length) throw new ProviderFailure(true);
  const rules = drafts.map((d) => safeguard(source, d, parts)).filter((f) => f !== null);
  // Rules take precedence when a model labels the same phrase more optimistically.
  const combined = [
    ...rules,
    ...verifiedAI.filter(
      (f) =>
        !rules.some(
          (r) =>
            r.category === f.category &&
            r.evidence.some((a) => f.evidence.some((b) => a.start < b.end && b.start < a.end)),
        ),
    ),
  ];
  const distinct = new Map<string, LocatedDraft>();
  for (const f of combined) {
    const key = [f.category, f.intent, copyQuote(f).toLowerCase()].join("|");
    if (!distinct.has(key) || f.status === "unclear") distinct.set(key, f);
  }
  const facts = resolveConflicts([...distinct.values()]);
  const requirements: Requirement[] = facts.map((f, i) => {
    const meta = catalogue[f.category],
      description = copyQuote(f);
    const title =
      f.title ??
      (f.intent === "exclusion"
        ? "Explicit exclusion"
        : f.status === "unclear"
          ? nameOf(f.category) + " needs clarification"
          : f.category === "scope" || f.intent === "deliverable"
            ? description[0].toUpperCase() + description.slice(1)
            : nameOf(f.category));
    const question = f.question || meta.question;
    return {
      id: "r" + (i + 1),
      category: f.category,
      status: f.status,
      intent: f.intent,
      title,
      description,
      evidence: f.evidence,
      priority: meta.priority,
      question: f.status === "unclear" ? question : "",
      explanation:
        f.explanation ??
        (f.status === "unclear"
          ? meta.reason
          : f.intent === "exclusion"
            ? "The client explicitly rules this work out."
            : f.intent === "dependency"
              ? "The source identifies an input or responsibility."
              : "The original wording explicitly supports this detail."),
    };
  });
  const expected: Category[] =
    relevant || verifiedAI.length
      ? [
          "scope",
          ...(projectProfiles[profile].fields as Category[]),
          "timeline",
          "budget",
          "acceptance",
        ]
      : ["scope"];
  if (
    profile === "general" &&
    facts.some((f) => f.category === "scope" && /\bapp(?:lication)?\b/i.test(copyQuote(f)))
  )
    expected.push("features");
  if (
    profile === "commerce" &&
    requirements.some(
      (r) => r.intent !== "exclusion" && /order|cart|checkout|online store/i.test(r.description),
    )
  )
    expected.push("payments", "fulfilment");
  if (model)
    for (const f of model.findings)
      if (
        f.status === "missing" &&
        !f.quotes.length &&
        (expected.includes(f.category) ||
          ["objective", "audience", "team", "support"].includes(f.category))
      )
        expected.push(f.category);
  for (const category of unique(expected)) {
    if (requirements.some((r) => r.category === category)) continue;
    const meta = catalogue[category];
    requirements.push({
      id: "r" + (requirements.length + 1),
      category,
      status: "missing",
      intent: "constraint",
      title: nameOf(category),
      description: unresolved,
      evidence: [],
      explanation: meta.reason,
      question: meta.question,
      priority: meta.priority,
    });
  }
  const pending = requirements.filter((r) => r.status !== "confirmed").sort(byImpact);
  const seen = new Set<string>();
  const questions = pending
    .flatMap((r) => {
      const key = r.question.toLowerCase().replace(/\W+/g, " ").trim();
      if (seen.has(key)) return [];
      seen.add(key);
      return [
        {
          id: "q" + r.id,
          category: r.category,
          priority: r.priority,
          question: r.question,
          reason: r.explanation,
          requirementIds: pending.filter((p) => p.question === r.question).map((p) => p.id),
        },
      ];
    })
    .slice(0, 8);
  const confirmed = requirements.filter((r) => r.status === "confirmed");
  const main = confirmed.find((r) => r.category === "scope" && r.intent === "deliverable");
  const projectTitle = main ? main.title : projectProfiles[profile].name + " review";
  const risks = questions.slice(0, 5).map((q) => ({
    id: "risk" + q.id,
    title: nameOf(q.category) + " decision",
    explanation: q.reason,
    severity: q.priority,
    requirementIds: q.requirementIds,
  }));
  return analysisSchema.parse({
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    projectTitle,
    projectType: projectProfiles[profile].name,
    originalRequest: source,
    summary: `${confirmed.length} confirmed ${confirmed.length === 1 ? "detail" : "details"}. ${pending.length} ${pending.length === 1 ? "decision needs" : "decisions need"} clarification before the scope is agreed.`,
    requirements,
    brief: buildBrief(requirements, profile),
    deliverables: confirmed
      .filter((r) => r.intent === "deliverable")
      .map((r) => ({
        id: "d" + r.id,
        title: r.title,
        description: r.description,
        checked: false,
        requirementIds: [r.id],
      })),
    questions,
    risks,
    readiness: readiness(requirements),
    analysisMode: model ? "ai" : "rule-based",
    provider: model ? provider : null,
  });
}
export async function analyze(
  source: string,
  config: Config,
  call: ProviderCall = providerCall(),
): Promise<AnalysisResult> {
  if (config.providerReady)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return assemble(source, modelSchema.parse(await call(source, config)), config.AI_PROVIDER);
      } catch (e) {
        if (e instanceof ProviderFailure && !e.retryable) break;
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 220));
      }
    }
  if (config.ENABLE_RULE_BASED_FALLBACK) return assemble(source);
  throw new ProviderFailure(true);
}
