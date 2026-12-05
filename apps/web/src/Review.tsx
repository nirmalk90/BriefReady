import { useState } from "react";
import {
  AlertCircle,
  Check,
  CircleCheck,
  FileSearch,
  Highlighter,
  ListFilter,
  Quote,
  ShieldCheck,
} from "lucide-react";
import {
  categoryNames,
  type AnalysisResult,
  type Evidence,
  type Requirement,
  type Status,
} from "../../../packages/shared/src/schema";
import { findingsText } from "../../../packages/shared/src/export";
import { CopyButton, StatusLabel, statusInfo } from "./ui";
import { InlineEditor, SectionHead, type EditorProps } from "./Editors";

export function Overview({
  review,
  showStatus,
}: {
  review: AnalysisResult;
  showStatus: (s: Status) => void;
}) {
  const { score, explanation, assessedCategories } = review.readiness;
  const level =
    score < 40
      ? "Major decisions unresolved"
      : score < 70
        ? "Needs clarification"
        : score < 90
          ? "Mostly defined"
          : "Well-defined request";
  return (
    <>
      <SectionHead title="Review overview" description={review.summary} />
      <div className="counts">
        {(["confirmed", "unclear", "missing"] as const).map((s) => (
          <button onClick={() => showStatus(s)} key={s}>
            <StatusLabel status={s} />
            <strong>{review.requirements.filter((r) => r.status === s).length}</strong>
          </button>
        ))}
      </div>
      <article className="score-card">
        <div className="between">
          <h3>Project readiness</h3>
          <span className="score">
            {score}
            <small>/100</small>
          </span>
        </div>
        <progress value={score} max="100" aria-label="Project readiness" />
        <strong>{level}</strong>
        <details className="calculation">
          <summary>How this score is calculated</summary>
          <p>{explanation}</p>
          <ul>
            {assessedCategories.map((c) => (
              <li key={c.label}>
                <span>{c.label}</span>
                <span>
                  {c.weight * c.completion} / {c.weight}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </article>
      <h3 className="subhead">
        <AlertCircle size={17} />
        Scope risks
      </h3>
      {review.risks.length ? (
        <div className="risk-list">
          {review.risks.map((r) => (
            <article key={r.id}>
              <div className="between">
                <strong>{r.title}</strong>
                <span className={"priority " + r.severity}>{r.severity} priority</span>
              </div>
              <p>{r.explanation}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-inline">No unresolved scope risks were identified.</p>
      )}
    </>
  );
}
export function Findings({
  review,
  change,
  notify,
  status,
  setStatus,
  highlight,
  reviewed,
  toggleReviewed,
}: EditorProps & {
  status: Status | "all";
  setStatus: (s: Status | "all") => void;
  highlight: (e: Evidence) => void;
  reviewed: string[];
  toggleReviewed: (id: string) => void;
}) {
  const [category, setCategory] = useState("all");
  const items = review.requirements.filter(
    (r) =>
      (status === "all" || r.status === status) && (category === "all" || r.category === category),
  );
  function save(r: Requirement, [title, description]: string[]) {
    change({
      ...review,
      requirements: review.requirements.map((i) =>
        i.id === r.id ? { ...i, title, description, edited: true } : i,
      ),
    });
  }
  return (
    <>
      <SectionHead
        title="Requirements"
        description="Inspect each finding against the client's original words."
        action={
          <CopyButton
            label="Copy confirmed"
            value={findingsText(review.requirements.filter((r) => r.status === "confirmed"))}
            notify={notify}
          />
        }
      />
      <div className="filter-row">
        <ListFilter size={17} />
        <label>
          <span className="sr-only">Filter by status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as Status | "all")}>
            <option value="all">All statuses</option>
            {Object.entries(statusInfo).map(([s, v]) => (
              <option key={s} value={s}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Filter by category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {[...new Set(review.requirements.map((r) => r.category))].map((c) => (
              <option value={c} key={c}>
                {categoryNames[c]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!items.length && <p className="empty-inline">No findings match these filters.</p>}
      {items.map((r) => (
        <article className="finding" key={r.id}>
          <div className="between">
            <StatusLabel status={r.status} />
            <span className="subtle">
              {categoryNames[r.category]} · {r.priority} priority
            </span>
          </div>
          <h3>{r.title}</h3>
          {r.description.toLowerCase() !== r.title.toLowerCase() && (
            <p className="finding-description">{r.description}</p>
          )}
          <p>{r.explanation}</p>
          {r.intent === "exclusion" && <span className="manual">Out of scope</span>}
          {r.edited && <span className="manual">User edited</span>}
          {r.evidence.length ? (
            <div className="evidence-list">
              <span>
                <ShieldCheck size={14} />
                Source quotation verified
              </span>
              {r.evidence.map((e) => (
                <button
                  className="evidence-link"
                  key={e.start + ":" + e.end}
                  onClick={() => highlight(e)}
                >
                  <Quote size={15} />
                  <span>{e.quote}</span>
                  <Highlighter size={13} />
                </button>
              ))}
            </div>
          ) : (
            <div className="no-evidence">
              <FileSearch size={15} />
              Not stated in the request.
            </div>
          )}
          {r.status === "unclear" && r.question && (
            <p className="next-question">
              <b>Ask the client</b> {r.question}
            </p>
          )}
          <div className="item-controls">
            <button
              className="btn quiet small"
              aria-pressed={reviewed.includes(r.id)}
              onClick={() => toggleReviewed(r.id)}
            >
              {reviewed.includes(r.id) ? <Check size={14} /> : <CircleCheck size={14} />}{" "}
              {reviewed.includes(r.id) ? "Reviewed by you" : "Mark reviewed"}
            </button>
            <InlineEditor
              label={"Edit finding " + r.title}
              fields={[
                { label: "Finding title", value: r.title },
                { label: "Finding description", value: r.description, long: true },
              ]}
              save={(v) => save(r, v)}
            />
          </div>
        </article>
      ))}
    </>
  );
}
