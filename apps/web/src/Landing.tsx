import { useState } from "react";
import {
  BookOpenCheck,
  Check,
  ClipboardList,
  FileText,
  Fingerprint,
  ListChecks,
  Menu,
  MessageSquareText,
  MousePointer2,
  PenLine,
  Plus,
  ScanText,
  ShieldCheck,
  TextCursorInput,
  X,
} from "lucide-react";
import { Brand, StatusLabel } from "./ui";
import { samples } from "../../../packages/shared/src/samples";

function ExampleReview() {
  const [active, setActive] = useState<number | null>(null);
  const quote = active === null ? null : __SAMPLE_REVIEW__[active].quote;
  const source = samples[0].text;
  return (
    <div className="example-stage" aria-label="Example project review">
      <div className="example-sheet">
        <div className="example-top">
          <span className="small-glyph">
            <BookOpenCheck size={17} />
          </span>
          <strong>Example review</strong>
          <span className="sample-tag">Bakery website</span>
        </div>
        <div className="example-body">
          <div className="example-label">
            <MessageSquareText size={15} />
            Client request
          </div>
          <blockquote>
            “
            {quote ? (
              <>
                {source.slice(0, quote.start)}
                <mark>{quote.quote}</mark>
                {source.slice(quote.end)}
              </>
            ) : (
              <>
                We need a website for our bakery with{" "}
                <span className="mint-underline">online ordering</span>. It should look modern and
                be ready <span className="amber-underline">ASAP</span>. We will send the logo.
              </>
            )}
            ”
          </blockquote>
          <div className="review-divider">
            <span />
            <span className="divider-icon">
              <ScanText size={15} />
            </span>
            <span />
          </div>
          <div className="example-label">
            <ClipboardList size={15} />
            Requirements
          </div>
          <div className="example-rows">
            {__SAMPLE_REVIEW__.map((r, i) => (
              <button
                type="button"
                key={r.status}
                aria-pressed={active === i}
                className={"example-row " + (active === i ? "selected" : "")}
                onClick={() => setActive(active === i ? null : i)}
              >
                <span>{r.title}</span>
                <StatusLabel status={r.status} />
              </button>
            ))}
          </div>
        </div>
        <div className="example-foot" aria-live="polite">
          {active === 2 ? (
            <>
              <FileText size={14} />
              Budget is not stated in this request.
            </>
          ) : (
            <>
              <MousePointer2 size={14} />
              Select a finding to inspect its source.
            </>
          )}
        </div>
      </div>
    </div>
  );
}
const steps = [
  [
    TextCursorInput,
    "Paste the request",
    "Start with the words your client sent by chat or email. A rough message is enough.",
  ],
  [
    ScanText,
    "Inspect the evidence",
    "Review what is confirmed, unclear or missing. Select a citation to see the original words.",
  ],
  [
    ListChecks,
    "Shape the brief",
    "Edit the draft, check deliverables and copy the questions you want to send back.",
  ],
] as const;
const faqs = [
  [
    "What can I paste into BriefReady?",
    "Use a project request in English from a chat, email or meeting note. You can review websites, apps, campaigns, design work and internal tools.",
  ],
  [
    "How does a finding get marked confirmed?",
    "Each confirmed finding needs a matching passage in your message. BriefReady checks the quotation and looks for qualifications such as conditions, exclusions and conflicting dates. You make the final judgment.",
  ],
  [
    "What happens to my client’s message?",
    "Your request is processed on the server and may go to the configured AI provider under its data-handling terms. BriefReady keeps the working review in browser memory. Reset or refresh clears this copy. Leave out credentials and sensitive personal information.",
  ],
  [
    "Can I change or share the result?",
    "Yes. Edit fields, requirements, checklist items and questions. Copy one section or the whole review, download Markdown or plain text, or print your review to PDF.",
  ],
];
export function Landing() {
  const [menu, setMenu] = useState(false);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="container top-inner">
          <Brand />
          <nav
            aria-label="Main navigation"
            className={menu ? "main-nav open" : "main-nav"}
            onClick={() => setMenu(false)}
          >
            <a href="#how">How It Works</a>
            <a href="#features">Features</a>
            <a href="/review?sample=bakery">Try Example</a>
          </nav>
          <div className="header-actions">
            <a className="btn primary compact" href="/review">
              Start Reviewing
            </a>
            <button
              type="button"
              className="btn icon-only menu-toggle"
              aria-label="Toggle navigation"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      <main id="main">
        <section className="container hero">
          <div className="hero-copy">
            <h1>
              Clear requirements.
              <br />
              Fewer surprises.
              <br />
              <em>Better projects.</em>
            </h1>
            <p>
              Turn incomplete client messages into structured, evidence-backed project briefs. Know
              what’s confirmed, what’s unclear and what you need to ask before work begins.
            </p>
            <div className="hero-actions">
              <a className="btn primary" href="/review">
                <ScanText size={18} />
                Analyze a Project Request
              </a>
              <a className="btn outline" href="/review?sample=bakery">
                <FileText size={17} />
                Try a Sample Request
              </a>
            </div>
            <div className="hero-meta">
              <span>
                <Check size={15} />
                No sign-in
              </span>
              <span>
                <ShieldCheck size={15} />
                Private by default
              </span>
            </div>
          </div>
          <ExampleReview />
        </section>
        <section className="how-section" id="how">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="section-kicker">How it works</span>
                <h2>From message to project brief.</h2>
              </div>
              <p>One request. Three steps to an agreed scope.</p>
            </div>
            <div className="step-grid">
              {steps.map(([Icon, title, body], i) => (
                <article className="step-card" key={title}>
                  <div className="step-head">
                    <span className={"step-icon tone-" + i}>
                      <Icon size={23} />
                    </span>
                    <span>Step {i + 1}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="container features" id="features">
          <div className="feature-intro">
            <span className="section-kicker">Why BriefReady</span>
            <h2>Small gaps become extra work.</h2>
            <p>
              “Make it modern” leaves the design open. “Ready soon” leaves the deadline open. Find
              those gaps before you quote, build or hand the request to a teammate.
            </p>
          </div>
          <div className="feature-list">
            {(
              [
                [
                  Fingerprint,
                  "Trace every finding",
                  "See the exact words behind a requirement and where they appeared in the original request.",
                ],
                [
                  PenLine,
                  "Keep the final say",
                  "Edit the working brief. User edits are labelled so the original evidence stays visible.",
                ],
                [
                  ShieldCheck,
                  "Control the session",
                  "No account or saved project history. See the processing mode and clear the review when you finish.",
                ],
              ] as const
            ).map(([Icon, title, body]) => (
              <article key={title}>
                <Icon size={21} />
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="faq-section">
          <div className="container faq-layout">
            <div>
              <span className="section-kicker">FAQ</span>
              <h2>Common questions</h2>
            </div>
            <div>
              {faqs.map(([q, a]) => (
                <details className="faq" key={q}>
                  <summary>
                    {q}
                    <Plus size={19} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="container footer">
        <Brand />
        <span>Team CoderX · CodeAstra India 2026</span>
        <a href="/review">Open workspace</a>
        <a href="https://github.com/nirmalk90/BriefReady">Source code</a>
      </footer>
    </>
  );
}
