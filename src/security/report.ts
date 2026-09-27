import type { Store } from "../storage/store.js";
import { analyze } from "./triage.js";
import { redact, now } from "../core.js";
export function report(store: Store, project: string, finding: string) {
  const d = store.decisions(project).find((d) => d.finding === finding);
  if (!d) throw new Error("Finding not found");
  const f = d.input,
    result = analyze(store, f);
  const evidence = result.evidence.map((id) => store.getEvidence(project, id));
  const corrections = store.db
    .prepare(
      "SELECT correction,reason,reviewer,created FROM feedback WHERE project=? AND finding=? ORDER BY id DESC",
    )
    .all(project, finding);
  const gates = {
    confirmed: result.classification === "CONFIRMED",
    authorized: result.authorized,
    no_unresolved_correction: corrections.length === 0,
    reproduction: f.reproduction.length >= 3,
    severity: !!result.severity,
    remediation: f.remediation.length >= 20,
    regression: f.regression.length >= 20,
    evidence: evidence.length >= 3,
    poc_verified: f.claims.poc_verified?.value === "yes",
  };
  const status = Object.values(gates).every(Boolean)
    ? "FINAL"
    : "DRAFT / NEEDS VALIDATION";
  const sections: Record<string, unknown> = {
    Title: f.title,
    Status: status,
    Summary: f.title,
    Environment: f.environment,
    Preconditions:
      "Current scope and controlled accounts; confirm fixture ownership and expected policy before reproduction.",
    "Test accounts": f.accounts,
    "Affected endpoint": f.endpoint,
    "Reproduction steps": f.reproduction,
    "Expected result": f.expected,
    "Actual result": f.actual,
    "Security impact": f.impact,
    "Why this is a bug": {
      classification: result.classification,
      stages: result.stages,
    },
    Severity: result.severity ?? "UNASSESSED",
    "Business severity": result.business_severity ?? "UNASSESSED",
    CWE: result.cwe,
    Evidence: evidence.map((e) => ({
      id: e.id,
      hash: e.blob,
      captured: e.captured,
      source: e.source,
      artifact: e.artifact,
    })),
    Remediation: f.remediation,
    "Regression test": f.regression,
    Cleanup:
      "No automatic state changes performed by this server. Verify cleanup for imported tests.",
  };
  const markdown = Object.entries(sections)
    .map(
      ([k, v]) =>
        "## " +
        k +
        "\n\n" +
        (typeof v === "string"
          ? v
          : "```json\n" + JSON.stringify(v, null, 2) + "\n```"),
    )
    .join("\n\n");
  const executive = `# ${f.title}\n\n${status}\n\nWhat happened: ${f.actual}\n\nWho is affected: controlled accounts ${f.accounts.join(", ")}; wider reach is not established.\n\nBusiness impact: ${f.impact}\n\nRisk: ${result.business_severity?.rating ?? "Unassessed"} (provisional).\n\nRecommended next action: ${f.remediation}\n`;
  const poc = {
    status,
    environment: f.environment,
    accounts: f.accounts,
    steps: f.reproduction,
    expected: f.expected,
    actual: f.actual,
    evidence: result.evidence,
    request_template: {
      method: "GET",
      url: f.endpoint,
      headers: { Authorization: "Bearer <CONTROLLED_ACCOUNT_TOKEN>" },
    },
    note: "Template only. Do not execute until setup and authorization are verified. No shell commands are emitted.",
    credential_setup:
      "Replace the redacted Authorization value with Bearer <CONTROLLED_ACCOUNT_TOKEN> at execution time. Never store the real credential in this report.",
  };
  store.transaction(() =>
    store.audit(project, "report.generate", {
      finding,
      decision_version: d.version,
      status,
      gates,
    }),
  );
  const output = redact({
    finding,
    decision_version: d.version,
    generated: now(),
    status,
    gates,
    corrections,
    technical: markdown,
    executive,
    poc,
  });
  const saved = store.putNode({
    project,
    entity: "report:" + finding,
    type: "REPORT",
    state: "INFERENCE",
    layer: "L2",
    summary: status + ": " + f.title,
    content: output,
    provenance: {
      source: "MCP_TOOL_DATA",
      reference: "decision:" + finding + ":" + d.version,
      evidence: result.evidence,
    },
  });
  return { ...output, report_node: saved.id };
}
