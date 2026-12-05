import {
  Check,
  CircleCheck,
  CircleHelp,
  Copy,
  FileQuestion,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Status } from "../../../packages/shared/src/schema";
import { writeClipboard } from "./lib";
export const statusInfo = {
  confirmed: { label: "Confirmed", icon: CircleCheck },
  unclear: { label: "Unclear", icon: CircleHelp },
  missing: { label: "Missing", icon: FileQuestion },
};
export function StatusLabel({ status }: { status: Status }) {
  const Icon = statusInfo[status].icon;
  return (
    <span className={"status " + status}>
      <Icon size={14} aria-hidden="true" />
      {statusInfo[status].label}
    </span>
  );
}
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="BriefReady home">
      <img src="/briefready.svg" alt="" width="34" height="34" />
      BriefReady
    </a>
  );
}
export function CopyButton({
  value,
  label = "Copy",
  notify,
  iconOnly = false,
}: {
  value: string;
  label?: string;
  notify: (s: string) => void;
  iconOnly?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await writeClipboard(value);
      setCopied(true);
      notify(label === "Copy" ? "Copied to clipboard." : label.replace(/^Copy /, "Copied ") + ".");
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      notify((e as Error).message);
    }
  }
  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      className={"btn quiet small " + (iconOnly ? "icon-only" : "")}
      onClick={copy}
      aria-label={label}
      title={label}
      disabled={!value}
    >
      <Icon size={15} />
      {!iconOnly && (copied ? "Copied" : label)}
    </button>
  );
}
export function Privacy({ provider }: { provider?: string | null }) {
  return (
    <details className="privacy-note">
      <summary>
        <ShieldCheck size={16} />
        How your request is processed
      </summary>
      <p>
        BriefReady processes this text to prepare your review.{" "}
        {provider === undefined
          ? "AI-assisted reviews may send it to the configured provider."
          : provider
            ? `AI-assisted analysis sends it to ${provider === "openai" ? "OpenAI" : "Google Gemini"}.`
            : "This service is using basic rules. Your text goes to the BriefReady server."}{" "}
        Provider data handling may apply. Your request stays in the open workspace until reset or
        refresh. Leave out sensitive personal information, passwords and credentials.
      </p>
    </details>
  );
}
export function Busy() {
  return (
    <span className="inline">
      <LoaderCircle className="spinner" size={16} />
      Analyzing request…
    </span>
  );
}
export function PanelTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h2 className="panel-title">
      {icon}
      {children}
    </h2>
  );
}
