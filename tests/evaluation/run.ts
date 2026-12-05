import { analyze, assemble } from "../../apps/api/src/analysis";
import { readConfig } from "../../apps/api/src/config";
import { validEvidence } from "../../apps/api/src/evidence";
import { cases } from "./cases";
const live = process.argv.includes("--ai");
const config = readConfig(process.env);
if (live && !config.providerReady)
  throw new Error("Live evaluation requires a configured provider and model.");
let passed = 0,
  assertions = 0,
  verified = 0,
  findings = 0,
  checklistLinks = 0,
  fallbacks = 0;
for (const c of cases) {
  const a = live ? await analyze(c.request, config) : assemble(c.request);
  const failures: string[] = [];
  function check(ok: boolean, description: string) {
    assertions++;
    if (!ok) failures.push(description);
  }
  for (const status of ["confirmed", "unclear"] as const)
    for (const phrase of c[status])
      check(
        a.requirements.some(
          (r) =>
            r.status === status &&
            r.evidence.some((e) => e.quote.toLowerCase().includes(phrase.toLowerCase())),
        ),
        status + " " + phrase,
      );
  for (const category of c.missing)
    check(
      a.requirements.some((r) => r.status === "missing" && r.category === category),
      "missing " + category,
    );
  for (const phrase of c.neverDeliver ?? [])
    check(
      !a.deliverables.some((d) =>
        (d.title + " " + d.description).toLowerCase().includes(phrase.toLowerCase()),
      ),
      "excluded output " + phrase,
    );
  for (const r of a.requirements) {
    findings++;
    if (r.status === "missing") {
      check(r.evidence.length === 0, "missing quotation");
      continue;
    }
    check(r.evidence.length > 0, "required quotation");
    for (const e of r.evidence) {
      check(validEvidence(c.request, e), "source offsets");
      verified++;
    }
  }
  for (const d of a.deliverables) {
    checklistLinks++;
    check(
      d.requirementIds.length > 0 &&
        d.requirementIds.every((id) =>
          a.requirements.some(
            (r) => r.id === id && r.status === "confirmed" && r.intent === "deliverable",
          ),
        ),
      "checklist support",
    );
  }
  if (live && a.analysisMode !== "ai") fallbacks++;
  if (!failures.length) passed++;
  console.log(
    `${failures.length ? "FAIL" : "PASS"}  ${c.name}${failures.length ? " — " + failures.join(", ") : ""}`,
  );
}
console.log(
  JSON.stringify({
    mode: live ? "live-provider" : "rule-based",
    cases: cases.length,
    passed,
    assertions,
    findings,
    verifiedQuotes: verified,
    checklistItems: checklistLinks,
    providerFallbacks: fallbacks,
  }),
);
if (passed !== cases.length || fallbacks) process.exitCode = 1;
