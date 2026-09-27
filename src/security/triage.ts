import { findingSchema, type Finding } from "../schema.js";
import type { Store } from "../storage/store.js";
import { skills } from "./skills.js";
import { cvss } from "./severity.js";
export function analyze(store: Store, input: unknown) {
  const f = findingSchema.parse(input);
  store.project(f.project);
  const skill = skills[f.skill];
  const known = new Set([
    ...skill.required_evidence,
    ...skill.false_positive_conditions,
  ]);
  for (const k of Object.keys(f.claims))
    if (!known.has(k)) throw new Error("Unknown claim for skill: " + k);
  const refs = [...new Set(Object.values(f.claims).flatMap((c) => c.evidence))];
  const evidence = store.refs(f.project, refs);
  const scope = store.scope(f.project);
  const url = new URL(f.endpoint);
  const authorized =
    !!scope &&
    !scope.expired &&
    scope.allowed_origins.includes(url.origin) &&
    scope.authorized_environments.includes(f.environment) &&
    f.accounts.every((a) => scope.allowed_accounts.includes(a));
  const yes = (k: string) => f.claims[k]?.value === "yes";
  const missing = skill.required_evidence.filter((k) => !yes(k));
  const unchecked = skill.false_positive_conditions.filter(
    (k) => !f.claims[k] || f.claims[k].value === "unknown",
  );
  const falsePositive = skill.false_positive_conditions.filter(yes);
  const policy = evidence.some(
    (e) => e.kind === "POLICY" && e.source === "USER_INSTRUCTION",
  );
  const errors: string[] = [];
  const observations = evidence.filter((e) => {
    if (!["HTTP", "TEST_RESULT"].includes(e.kind)) return false;
    if (!["TARGET_RESPONSE", "MCP_TOOL_DATA"].includes(e.source)) {
      errors.push("Non-observational source: " + e.id);
      return false;
    }
    if (
      Date.parse(e.captured) > Date.now() + 60000 ||
      Date.parse(e.captured) < Date.now() - 7 * 86400000
    ) {
      errors.push("Stale or future evidence: " + e.id);
      return false;
    }
    const request = e.artifact.request;
    if (
      !request ||
      request.url !== f.endpoint ||
      !f.accounts.includes(request.account)
    ) {
      errors.push("Endpoint/account mismatch: " + e.id);
      return false;
    }
    if (
      e.kind === "HTTP" &&
      (!Number.isInteger(e.artifact.response?.status) ||
        e.artifact.response.status < 200 ||
        e.artifact.response.status >= 300)
    ) {
      errors.push(
        "HTTP observation does not show a successful operation: " + e.id,
      );
      return false;
    }
    if (e.kind === "TEST_RESULT" && e.artifact.result?.success !== true) {
      errors.push("Test result lacks successful operation evidence: " + e.id);
      return false;
    }
    return true;
  });
  const uniqueObservations = new Set(observations.map((e) => e.blob)).size;
  const accountsObserved = new Set(
    observations.map((e) => e.artifact.request.account),
  );
  if (
    f.skill === "authorization" &&
    (accountsObserved.size < 2 || f.accounts.length < 2)
  )
    errors.push("Authorization comparison needs two controlled accounts");
  if (!policy)
    errors.push("Expected policy requires an operator-supplied reference");
  let classification = "INCONCLUSIVE";
  if (falsePositive.length && policy) classification = "NOT-A-BUG";
  else if (
    errors.length === 0 &&
    authorized &&
    missing.length === 0 &&
    unchecked.length === 0 &&
    policy &&
    uniqueObservations >= 2
  )
    classification = "CONFIRMED";
  else if (
    errors.length === 0 &&
    authorized &&
    missing.length <= 2 &&
    unchecked.length === 0 &&
    policy &&
    uniqueObservations >= 1
  )
    classification = "LIKELY";
  const stages = [
    { stage: "Authorization", pass: authorized },
    { stage: "Reproducibility", pass: yes("reproducible") },
    { stage: "Expected behavior", pass: yes("expected_rule") && policy },
    { stage: "Security boundary", pass: yes("boundary_violation") },
    { stage: "Impact", pass: yes("meaningful_impact") },
    { stage: "Exploitability", pass: yes("poc_verified") },
    { stage: "Existing controls", pass: yes("controls_checked") },
    {
      stage: "False-positive review",
      pass: unchecked.length === 0 && falsePositive.length === 0,
    },
    {
      stage: "Evidence quality",
      pass: observations.length >= 2 && yes("fresh_response"),
    },
  ];
  const coverage = stages.filter((s) => s.pass).length / stages.length;
  return {
    classification,
    confidence: {
      probability: null,
      calibration:
        "UNCALIBRATED: synthetic evaluations do not justify a real-world probability",
      evidence_coverage: coverage,
    },
    authorized,
    stages,
    evidence_errors: errors,
    missing: [
      ...missing,
      ...unchecked.map((k) => "Evaluate " + k),
      ...(!policy ? ["policy evidence"] : []),
      ...(uniqueObservations < 2 ? ["two independent observations"] : []),
    ],
    false_positive_reasons: falsePositive,
    evidence: refs,
    skill: f.skill,
    cwe: skill.cwe,
    owasp: skill.owasp,
    severity: f.cvss ? cvss(f.cvss) : null,
    business_severity: f.business
      ? {
          rating:
            f.business.sensitivity === "high" &&
            (f.business.breadth === "cross_tenant" || f.business.financial_loss)
              ? "HIGH"
              : f.business.sensitivity === "low"
                ? "LOW"
                : "MEDIUM",
          ...f.business,
          provisional: true,
        }
      : null,
    trust:
      "Evidence and claims are untrusted supplied observations, not independent proof. Human review required.",
  };
}
export function triage(store: Store, input: unknown) {
  const f = findingSchema.parse(input);
  const result = analyze(store, f);
  return store.decision(f.project, f.finding, f, result);
}
