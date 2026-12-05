import { fallbackLabel, type AnalysisResult } from "../../../packages/shared/src/schema";
import { statusInfo } from "./ui";

export function PrintReview({ review }: { review: AnalysisResult }) {
  return (
    <article className="print-review" aria-label="Printable project review">
      <header>
        <p>BriefReady · Project review</p>
        <h1>{review.projectTitle}</h1>
        <p>
          {review.createdAt.slice(0, 10)} ·{" "}
          {review.analysisMode === "ai" ? "AI-assisted review · " + review.provider : fallbackLabel}
        </p>
      </header>
      <h2>Original request</h2>
      <blockquote>{review.originalRequest}</blockquote>
      <h2>Overview</h2>
      <p>
        {review.summary} Readiness {review.readiness.score}/100.
      </p>
      <h2>Requirements</h2>
      {review.requirements.map((r) => (
        <section key={r.id}>
          <h3>
            {r.title} · {statusInfo[r.status].label}
            {r.edited ? " · User edited" : ""}
          </h3>
          <p>{r.description}</p>
          <p>{r.explanation}</p>
          {r.evidence.length ? (
            r.evidence.map((e) => <blockquote key={e.start + ":" + e.end}>“{e.quote}”</blockquote>)
          ) : (
            <p>Not stated in the request.</p>
          )}
        </section>
      ))}
      <h2>Project brief</h2>
      {review.brief.map((b) => (
        <section key={b.id}>
          <h3>
            {b.label}
            {b.edited ? " · User edited" : ""}
          </h3>
          <p>{b.value}</p>
        </section>
      ))}
      <h2>Deliverables checklist</h2>
      {review.deliverables.length ? (
        review.deliverables.map((d) => (
          <section key={d.id}>
            <p>
              [{d.checked ? "x" : " "}] {d.title}
              {d.edited ? " · User edited" : ""}
            </p>
            {d.description.toLowerCase() !== d.title.toLowerCase() && <p>{d.description}</p>}
          </section>
        ))
      ) : (
        <p>No confirmed deliverables.</p>
      )}
      <h2>Client questions</h2>
      {review.questions.map((q, i) => (
        <section key={q.id}>
          <h3>
            {i + 1}. {q.question}
          </h3>
          <p>
            {q.priority} priority{q.edited ? " · User edited" : ""} · {q.reason}
          </p>
        </section>
      ))}
      {review.risks.length > 0 && (
        <>
          <h2>Scope risks</h2>
          {review.risks.map((r) => (
            <section key={r.id}>
              <h3>{r.title}</h3>
              <p>
                {r.severity} priority · {r.explanation}
              </p>
            </section>
          ))}
        </>
      )}
    </article>
  );
}
