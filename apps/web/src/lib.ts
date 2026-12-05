import {
  analysisSchema,
  healthSchema,
  type AnalysisResult,
} from "../../../packages/shared/src/schema";
export async function fetchHealth(signal?: AbortSignal) {
  const r = await fetch("/api/health", { signal });
  if (!r.ok) throw new Error("Service unavailable.");
  return healthSchema.parse(await r.json());
}
export async function requestAnalysis(
  request: string,
  signal: AbortSignal,
): Promise<AnalysisResult> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ request }),
    signal,
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("The service could not return a review. Please try again.");
  }
  if (!response.ok)
    throw new Error(
      typeof data?.error?.message === "string"
        ? data.error.message
        : "The service could not complete the review. Please try again.",
    );
  const result = analysisSchema.safeParse(data);
  if (!result.success || result.data.originalRequest !== request)
    throw new Error("The review could not be verified. Please retry.");
  return result.data;
}
export async function writeClipboard(value: string) {
  if (navigator.clipboard?.writeText)
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      /* Try the platform selection fallback. */
    }
  const previous = document.activeElement,
    area = document.createElement("textarea");
  area.value = value;
  area.className = "clipboard-proxy";
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } finally {
    area.remove();
    if (previous instanceof HTMLElement) previous.focus();
  }
  if (!ok) throw new Error("Copy is blocked by the browser. Use Export text to save the review.");
}
export function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
