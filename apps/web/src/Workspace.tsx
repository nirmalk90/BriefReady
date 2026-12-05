import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  BookOpen,
  ChevronDown,
  ClipboardPaste,
  Download,
  FileDown,
  FileSearch,
  FileText,
  FolderOpen,
  LayoutGrid,
  ListChecks,
  ListFilter,
  MessageSquareText,
  Pencil,
  Printer,
  RotateCcw,
  ScanText,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import {
  defaultMaxLength,
  fallbackLabel,
  inputSchema,
  minLength,
  type AnalysisResult,
  type Evidence,
  type Health,
  type Status,
} from "../../../packages/shared/src/schema";
import { exportReview } from "../../../packages/shared/src/export";
import { samples } from "../../../packages/shared/src/samples";
import { Brand, Busy, CopyButton, PanelTitle, Privacy } from "./ui";
import { download, fetchHealth, requestAnalysis } from "./lib";
import { Findings, Overview } from "./Review";
import { BriefEditor, Deliverables, Questions } from "./Editors";

const sections = [
  ["Overview", LayoutGrid],
  ["Requirements", ListFilter],
  ["Project Brief", BookOpen],
  ["Deliverables", ListChecks],
  ["Client Questions", MessageSquareText],
] as const;
type Tab = (typeof sections)[number][0];
const sampleOnOpen = () =>
  samples.find((s) => s.id === new URLSearchParams(location.search).get("sample"));
export function Workspace() {
  const [text, setText] = useState<string>(() => sampleOnOpen()?.text ?? ""),
    [sample, setSample] = useState<string>(() => sampleOnOpen()?.id ?? "");
  const [health, setHealth] = useState<Health>(),
    [healthFailed, setHealthFailed] = useState(false);
  const [baseline, setBaseline] = useState<AnalysisResult | null>(null),
    [review, setReview] = useState<AnalysisResult | null>(null),
    [undo, setUndo] = useState<AnalysisResult | null>(null);
  const [tab, setTab] = useState<Tab>("Overview"),
    [status, setStatus] = useState<Status | "all">("all");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [toast, setToast] = useState(""),
    [editing, setEditing] = useState(true);
  const [evidence, setEvidence] = useState<Evidence | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [reviewed, setReviewed] = useState<string[]>([]);
  const [exportOpen, setExportOpen] = useState(false),
    [resetConfirm, setResetConfirm] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null),
    sourceMark = useRef<HTMLElement>(null),
    sourcePanel = useRef<HTMLDivElement>(null);
  const activeCall = useRef<AbortController | null>(null),
    noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const limit = health?.maxRequestLength ?? defaultMaxLength;
  function notify(message: string) {
    clearTimeout(noticeTimer.current);
    setToast(message);
    noticeTimer.current = setTimeout(() => setToast(""), 4500);
  }
  useEffect(() => {
    const ctrl = new AbortController();
    fetchHealth(ctrl.signal)
      .then((h) => {
        setHealth(h);
        setHealthFailed(false);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setHealthFailed(true);
      });
    return () => {
      ctrl.abort();
      activeCall.current?.abort();
      clearTimeout(noticeTimer.current);
    };
  }, []);
  useEffect(() => {
    if (evidence) {
      sourceMark.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
      sourcePanel.current?.focus({ preventScroll: true });
    }
  }, [evidence]);
  function reset() {
    activeCall.current?.abort();
    activeCall.current = null;
    setBusy(false);
    setText("");
    setSample("");
    setReview(null);
    setBaseline(null);
    setUndo(null);
    setEvidence(null);
    setError("");
    setSelected([]);
    setReviewed([]);
    setTab("Overview");
    setStatus("all");
    setEditing(true);
    setResetConfirm(false);
    setExportOpen(false);
    history.replaceState(null, "", "/review");
    notify("Workspace cleared.");
    setTimeout(() => inputRef.current?.focus(), 0);
  }
  function change(next: AnalysisResult) {
    setUndo(review);
    setReview(next);
  }
  async function run(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!inputSchema(limit).safeParse({ request: text }).success) {
      setError(
        `Enter between ${minLength} and ${limit.toLocaleString()} characters of project text.`,
      );
      inputRef.current?.focus();
      return;
    }
    const controller = new AbortController();
    activeCall.current?.abort();
    activeCall.current = controller;
    setBusy(true);
    try {
      const result = await requestAnalysis(text, controller.signal);
      if (controller.signal.aborted) return;
      setReview(result);
      setBaseline(result);
      setEditing(false);
      setTab("Overview");
      setStatus("all");
      setEvidence(null);
      setUndo(null);
      setSelected(result.questions.map((q) => q.id));
      setReviewed([]);
      setExportOpen(false);
      setResetConfirm(false);
      notify("Review ready.");
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof TypeError
            ? "Could not reach BriefReady. Your text is still here. Please retry."
            : (e as Error).message,
        );
    } finally {
      if (activeCall.current === controller) {
        activeCall.current = null;
        setBusy(false);
      }
    }
  }
  async function paste() {
    try {
      const value = await navigator.clipboard.readText();
      setText(value);
      setSample("");
      setError("");
      inputRef.current?.focus();
    } catch {
      setError(
        "Clipboard access is unavailable. Paste directly into the request box with your keyboard or touch menu.",
      );
      inputRef.current?.focus();
    }
  }
  function highlight(e: Evidence) {
    const source = review?.originalRequest ?? "";
    if (
      e.start < 0 ||
      e.end > source.length ||
      e.start >= e.end ||
      source.slice(e.start, e.end) !== e.quote
    ) {
      notify(
        "This quotation could not be located. The original request is available in the source panel.",
      );
      return;
    }
    setEditing(false);
    setEvidence({ ...e });
    notify("Highlighted in the original request.");
  }
  function exportFile(format: "markdown" | "text") {
    if (!review) return;
    download(
      "briefready-review." + (format === "markdown" ? "md" : "txt"),
      exportReview(review, format),
      format === "markdown" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8",
    );
    setExportOpen(false);
    notify("Export downloaded.");
  }
  const editorProps = review ? { review, change, notify } : null;
  return (
    <>
      <a className="skip" href="#workspace">
        Skip to workspace
      </a>
      <header className="topbar">
        <div className="app-container top-inner">
          <div className="workspace-brand">
            <Brand />
            <span className="crumb-divider">/</span>
            <span>Workspace</span>
          </div>
          <button
            onClick={() => (text || review ? setResetConfirm(true) : reset())}
            className="btn quiet small"
          >
            <RotateCcw size={15} />
            Reset session
          </button>
        </div>
      </header>
      <main className="app-container workspace" id="workspace">
        <div className="workspace-heading">
          <div>
            <h1>Review workspace</h1>
            <p>Keep the original request close as you work through the brief.</p>
          </div>
          {review && (
            <div className="export-wrap">
              <button
                className="btn outline compact"
                aria-expanded={exportOpen}
                onClick={() => setExportOpen(!exportOpen)}
              >
                <Download size={16} />
                Export review
                <ChevronDown size={14} />
              </button>
              {exportOpen && (
                <div className="export-box">
                  <button onClick={() => exportFile("markdown")}>
                    <FileDown size={16} />
                    Download Markdown
                  </button>
                  <button onClick={() => exportFile("text")}>
                    <AlignLeft size={16} />
                    Download plain text
                  </button>
                  <button
                    onClick={() => {
                      setExportOpen(false);
                      window.print();
                    }}
                  >
                    <Printer size={16} />
                    Print / save PDF
                  </button>
                  <CopyButton
                    label="Copy entire review"
                    value={exportReview(review)}
                    notify={notify}
                  />
                </div>
              )}
            </div>
          )}
        </div>
        {resetConfirm && (
          <div className="confirm-reset" role="alert">
            <span>Clear this request and all edits from the workspace?</span>
            <button className="btn outline small" onClick={() => setResetConfirm(false)}>
              Keep review
            </button>
            <button className="btn primary small" onClick={reset}>
              Clear session
            </button>
          </div>
        )}
        <div className="work-grid">
          <aside className="source-column">
            <section
              className="panel source-panel"
              ref={sourcePanel}
              tabIndex={-1}
              aria-label="Original project request"
            >
              <div className="panel-bar">
                <PanelTitle icon={<FileText size={18} />}>Original request</PanelTitle>
                {review && (
                  <button
                    className="btn quiet small"
                    onClick={() => {
                      setEditing(!editing);
                      setEvidence(null);
                      setError("");
                    }}
                  >
                    {editing ? <FileText size={14} /> : <Pencil size={14} />}{" "}
                    {editing ? "View source" : "Edit input"}
                  </button>
                )}
              </div>
              {editing ? (
                <form className="input-form" onSubmit={run}>
                  <label htmlFor="sample">Sample request</label>
                  <select
                    id="sample"
                    disabled={busy}
                    value={sample}
                    onChange={(e) => {
                      setSample(e.target.value);
                      const value = samples.find((s) => s.id === e.target.value);
                      if (value) setText(value.text);
                      setError("");
                    }}
                  >
                    <option value="">Choose a sample…</option>
                    {samples.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <div className="between input-label">
                    <label htmlFor="request">Client message</label>
                    <button
                      type="button"
                      className="btn quiet small"
                      onClick={paste}
                      disabled={busy}
                    >
                      <ClipboardPaste size={14} />
                      Paste
                    </button>
                  </div>
                  <textarea
                    id="request"
                    ref={inputRef}
                    value={text}
                    disabled={busy}
                    onChange={(e) => {
                      setText(e.target.value);
                      setSample("");
                      setError("");
                    }}
                    aria-describedby="character-count input-error"
                    placeholder="Paste the client’s message here. For example, “We need a website for our bakery with online ordering…”"
                  />
                  <div className="between input-meta">
                    <span id="character-count" className={text.length > limit ? "invalid" : ""}>
                      {text.length.toLocaleString()} / {limit.toLocaleString()} characters
                    </span>
                    <button
                      type="button"
                      className="btn quiet small"
                      disabled={!text || busy}
                      onClick={() => {
                        setText("");
                        setSample("");
                        setError("");
                        inputRef.current?.focus();
                      }}
                    >
                      Clear text
                    </button>
                  </div>
                  {review && text !== review.originalRequest && (
                    <p className="subtle">
                      Analyzing this text will replace the current review and its edits.
                    </p>
                  )}
                  {error && (
                    <p id="input-error" role="alert" className="error-message">
                      {error}
                    </p>
                  )}
                  <button type="submit" disabled={busy} className="btn primary analyze">
                    {busy ? (
                      <Busy />
                    ) : (
                      <>
                        <ScanText size={18} />
                        Analyze Request
                      </>
                    )}
                  </button>
                </form>
              ) : (
                review && (
                  <div className="source-view">
                    <p className="source-label">
                      <MessageSquareText size={15} />
                      Client message
                    </p>
                    <div className="source-text" data-testid="original-source">
                      {evidence ? (
                        <>
                          {review.originalRequest.slice(0, evidence.start)}
                          <mark ref={sourceMark}>
                            {review.originalRequest.slice(evidence.start, evidence.end)}
                          </mark>
                          {review.originalRequest.slice(evidence.end)}
                        </>
                      ) : (
                        review.originalRequest
                      )}
                    </div>
                    <div className="between">
                      <span className="subtle">
                        {review.originalRequest.length.toLocaleString()} characters
                      </span>
                      <CopyButton
                        value={review.originalRequest}
                        label="Copy original"
                        notify={notify}
                      />
                    </div>
                  </div>
                )
              )}
              <div className="source-bottom">
                <p className="processing-mode">
                  <ShieldCheck size={15} />
                  {health?.provider
                    ? `AI provider · ${health.provider === "openai" ? "OpenAI" : "Google Gemini"}`
                    : health
                      ? "Processing mode · Basic rules"
                      : healthFailed
                        ? "Provider status unavailable"
                        : "Checking processing mode…"}
                </p>
                <Privacy provider={health?.provider} />
              </div>
            </section>
          </aside>
          <section className="panel results-panel" aria-label="Analysis results" aria-busy={busy}>
            {!review ? (
              <>
                <div className="panel-bar">
                  <PanelTitle icon={<ListChecks size={18} />}>Project review</PanelTitle>
                </div>
                <div className="empty-state">
                  <div className="empty-symbol">
                    <FileSearch size={32} strokeWidth={1.5} />
                  </div>
                  <h2>{busy ? "Analyzing your request" : "Your review will appear here"}</h2>
                  <p>
                    {busy
                      ? "Checking the request and its source evidence."
                      : "Add a client message and select Analyze Request to see what’s confirmed, unclear and missing."}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="generated-top">
                  <span className="small-glyph">
                    <FolderOpen size={18} />
                  </span>
                  <div>
                    <span className="subtle">Project review</span>
                    <h2>{review.projectTitle}</h2>
                  </div>
                  {undo && (
                    <button
                      className="btn quiet small undo"
                      onClick={() => {
                        setReview(undo);
                        setUndo(null);
                        notify("Last edit undone.");
                      }}
                    >
                      <Undo2 size={14} />
                      Undo edit
                    </button>
                  )}
                </div>
                <div className={"mode-banner " + (review.analysisMode === "ai" ? "ai" : "")}>
                  <ShieldCheck size={15} />
                  {review.analysisMode === "ai"
                    ? `AI-assisted review · ${review.provider === "openai" ? "OpenAI" : "Google Gemini"} · Source quotations verified`
                    : fallbackLabel}
                </div>
                <nav className="section-tabs" aria-label="Review sections">
                  {sections.map(([name, Icon]) => (
                    <button
                      key={name}
                      onClick={() => setTab(name)}
                      aria-current={tab === name ? "page" : undefined}
                    >
                      <Icon size={15} />
                      {name}
                    </button>
                  ))}
                </nav>
                <div className="result-content" key={review.id}>
                  {tab === "Overview" ? (
                    <Overview
                      review={review}
                      showStatus={(s) => {
                        setStatus(s);
                        setTab("Requirements");
                      }}
                    />
                  ) : tab === "Requirements" ? (
                    <Findings
                      {...editorProps!}
                      status={status}
                      setStatus={setStatus}
                      highlight={highlight}
                      reviewed={reviewed}
                      toggleReviewed={(id) =>
                        setReviewed(
                          reviewed.includes(id)
                            ? reviewed.filter((x) => x !== id)
                            : [...reviewed, id],
                        )
                      }
                    />
                  ) : tab === "Project Brief" ? (
                    <BriefEditor {...editorProps!} baseline={baseline!} />
                  ) : tab === "Deliverables" ? (
                    <Deliverables {...editorProps!} />
                  ) : (
                    <Questions {...editorProps!} selected={selected} setSelected={setSelected} />
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </main>
      <div className={toast ? "toast visible" : "toast"} role="status" aria-live="polite">
        {toast}
      </div>
      {review && (
        <article className="print-review">
          <pre>{exportReview(review)}</pre>
        </article>
      )}
    </>
  );
}
