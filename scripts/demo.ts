import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { startLab } from "../src/security/lab.js";
import { skills } from "../src/security/skills.js";
import { confined, ROOT, directory } from "../src/core.js";
const lab = await startLab();
const client = new Client(
  { name: "sentinel-demo", version: "0.1.0" },
  { versionNegotiation: { mode: "auto" } },
);
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [confined("dist/src/mcp/server.js")],
  cwd: ROOT,
  env: {
    ...(process.env as Record<string, string>),
    SENTINEL_DB: confined("work/demo-" + randomUUID() + ".sqlite"),
  },
  stderr: "pipe",
});
async function call(name: string, args: Record<string, unknown>) {
  const reply = await client.callTool({ name, arguments: args });
  if (reply.isError) throw new Error(JSON.stringify(reply.content));
  return (reply.structuredContent as any).result;
}
try {
  await client.connect(transport);
  await call("project_open", {
    project: "demo",
    name: "Synthetic local authorization demo",
  });
  await call("scope_register", {
    project: "demo",
    target: "Owned local synthetic lab",
    authorized_domains: ["127.0.0.1"],
    authorized_environments: ["lab"],
    prohibited_actions: ["POST", "PUT", "PATCH", "DELETE"],
    rate_limits: { requests_per_minute: 10, max_response_bytes: 8192 },
    allowed_accounts: ["A", "B"],
    assessment_owner: "Local demo operator",
    scope_expiry: new Date(Date.now() + 3600000).toISOString(),
    authorization_reference:
      "Local lab process started by this demo; synthetic fixtures only",
    allowed_origins: [lab.origin],
    allow_loopback: true,
  });
  const results = [];
  for (const [path, isPublic] of [
    ["/objects/1", false],
    ["/public/1", true],
  ] as const) {
    const endpoint = lab.origin + path;
    const evidence = [];
    for (const account of ["A", "B"])
      evidence.push(
        (
          await call("security_controlled_get", {
            project: "demo",
            url: endpoint,
            environment: "lab",
            account,
            authorization: "Bearer lab-" + account,
          })
        ).id,
      );
    const policy = await call("evidence_store", {
      project: "demo",
      kind: "POLICY",
      source: "USER_INSTRUCTION",
      captured_at: new Date().toISOString(),
      description: "Synthetic lab contract",
      artifact: {
        endpoint,
        owner: "A",
        visibility: isPublic ? "public" : "private",
        sharing: false,
        controlled_accounts: ["A", "B"],
      },
    });
    const claims: Record<string, unknown> = {};
    for (const key of skills.authorization.required_evidence)
      claims[key] = {
        value: "yes",
        evidence: key === "expected_rule" ? [policy.id] : evidence,
        rationale:
          "Demo fixture contract and two controlled responses; only the synthetic lab is in scope.",
      };
    for (const key of skills.authorization.false_positive_conditions)
      claims[key] = {
        value: key === "public_object" && isPublic ? "yes" : "no",
        evidence: [policy.id, ...evidence],
        rationale:
          "Explicit fixture definition; private endpoint has no sharing/admin/cache relationship; public endpoint is intentional.",
      };
    const finding = isPublic ? "public-object" : "private-object";
    const result = await call("security_triage", {
      project: "demo",
      finding,
      title: isPublic
        ? "Intentionally public object"
        : "Synthetic cross-user private object",
      skill: "authorization",
      endpoint,
      environment: "lab",
      accounts: ["A", "B"],
      claims,
      expected: isPublic
        ? "Both controlled users may read the public object"
        : "Only A may read its private object; B must receive 403",
      actual: "Both controlled users received a 200 response",
      impact: isPublic
        ? "Public fixture data only"
        : "One synthetic private fixture returned to unrelated controlled user B",
      reproduction: [
        "Start the included local lab and record its loopback origin.",
        "GET " + path + " with Authorization Bearer lab-A.",
        "Repeat the identical GET with Authorization Bearer lab-B and compare the fixture.",
      ],
      remediation:
        "Check object ownership server-side before returning private fields; preserve intended public access.",
      regression:
        "Assert private object denies unrelated B and allows owner A; public fixture allows both.",
      cvss: "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N",
    });
    const expected = isPublic ? "NOT-A-BUG" : "CONFIRMED";
    if (result.classification !== expected)
      throw new Error("Unexpected demo classification");
    results.push({
      finding,
      classification: result.classification,
      evidence: result.evidence,
    });
    if (!isPublic) {
      const report = await call("security_report", {
        project: "demo",
        finding,
      });
      if (report.status !== "FINAL") throw new Error("Demo report gate failed");
    }
  }
  await call("task_update", {
    project: "demo",
    task: "lab-review",
    status: "DONE",
    summary: "Compared private and public fixtures",
    next_actions: [],
    evidence: results[0].evidence,
  });
  const resumed = await call("project_resume", { project: "demo" });
  const summary = {
    date: new Date().toISOString(),
    protocol: client.getProtocolEra(),
    synthetic_only: true,
    results,
    completed_tasks: resumed.completed_count,
  };
  directory("outputs");
  writeFileSync(
    confined("outputs/demo-summary.json"),
    JSON.stringify(summary, null, 2),
  );
  console.log(JSON.stringify(summary, null, 2));
} finally {
  await client.close();
  await lab.close();
}
