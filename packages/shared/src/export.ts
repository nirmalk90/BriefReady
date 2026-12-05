import { fallbackLabel, type AnalysisResult, type Requirement } from "./schema";
export const clientIntro =
  "Hi, thanks for sharing the project requirements. Before we get started, I'd like to clarify a few details so that we can agree on the scope and avoid unnecessary revisions.";
export function clientMessage(questions: AnalysisResult["questions"]) {
  return clientIntro + "\n\n" + questions.map((q, i) => `${i + 1}. ${q.question}`).join("\n");
}
export const briefText = (a: AnalysisResult) =>
  a.brief.map((b) => b.label + (b.edited ? " (user edited)" : "") + "\n" + b.value).join("\n\n");
export const checklistText = (a: AnalysisResult) =>
  a.deliverables
    .map(
      (d) =>
        `[${d.checked ? "x" : " "}] ${d.title}${d.description && d.description.toLowerCase() !== d.title.toLowerCase() ? " — " + d.description : ""}${d.edited ? " (user edited)" : ""}`,
    )
    .join("\n");
export const questionsText = (a: AnalysisResult) =>
  a.questions
    .map((q, i) => `${i + 1}. [${q.priority}] ${q.question}${q.edited ? " (user edited)" : ""}`)
    .join("\n");
export const findingsText = (items: Requirement[]) =>
  items
    .map((r) =>
      [
        `[${r.status}] ${r.title}${r.edited ? " (user edited)" : ""}`,
        r.description,
        ...(r.evidence.length
          ? r.evidence.map((e) => "Source: “" + e.quote + "”")
          : ["Not stated in the request."]),
        r.explanation,
      ].join("\n"),
    )
    .join("\n\n");
function escapeMarkdown(s: string) {
  return s
    .replace(/([\\`*_{}[\]()<>#+!|~])/g, "\\$1")
    .replace(/^(\s*)([-=])/gm, "$1\\$2")
    .replace(/^(\s*\d+)\./gm, "$1\\.");
}
export function exportReview(a: AnalysisResult, format: "markdown" | "text" = "text") {
  const md = format === "markdown",
    safe = (s: string) => (md ? escapeMarkdown(s) : s);
  const blocks = [
    [
      md ? "# " + safe(a.projectTitle) : a.projectTitle,
      new Date(a.createdAt).toISOString().slice(0, 10),
      a.analysisMode === "ai" ? "AI-assisted review · " + a.provider : fallbackLabel,
    ].join("\n"),
    ...[
      ["Original request", a.originalRequest],
      ["Overview", a.summary + "\nReadiness: " + a.readiness.score + "/100"],
      ["Requirements", findingsText(a.requirements)],
      ["Project brief", briefText(a)],
      ["Deliverables checklist", checklistText(a) || "No confirmed deliverables."],
      ["Client questions", questionsText(a) || "No outstanding questions."],
      [
        "Scope risks",
        a.risks.map((r) => `[${r.severity}] ${r.title} — ${r.explanation}`).join("\n") ||
          "No identified risks.",
      ],
    ].map(
      ([label, body]) =>
        (md ? "## " : "") +
        label +
        "\n\n" +
        (md && label === "Deliverables checklist"
          ? body
              .split("\n")
              .map((s) =>
                /^\[[x ]\]/.test(s) ? "- " + s.slice(0, 3) + " " + safe(s.slice(4)) : safe(s),
              )
              .join("\n")
          : safe(body)),
    ),
  ];
  return blocks.join("\n\n");
}
