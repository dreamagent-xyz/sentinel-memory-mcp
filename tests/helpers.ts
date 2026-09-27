import { randomUUID } from "node:crypto";
import { Store } from "../src/storage/store.js";
import { now } from "../src/core.js";
import { skills } from "../src/security/skills.js";
export function fixture() {
  const store = new Store("work/test-" + randomUUID() + ".sqlite");
  store.createProject("p", "Project");
  store.createProject("other", "Other");
  return store;
}
export function scope(project = "p", origin = "https://example.com") {
  return {
    project,
    target: "Controlled assessment",
    authorized_domains: [new URL(origin).hostname],
    authorized_environments: ["lab"],
    prohibited_actions: ["POST", "DELETE"],
    rate_limits: { requests_per_minute: 60, max_response_bytes: 8192 },
    allowed_accounts: ["A", "B"],
    assessment_owner: "Local test operator",
    scope_expiry: new Date(Date.now() + 86400000).toISOString(),
    authorization_reference: "Synthetic lab authorization",
    allowed_origins: [origin],
    allow_loopback: origin.includes("127.0.0.1"),
  };
}
export function seedFinding(store: Store, skill = "authorization") {
  store.registerScope(scope());
  const policy = store.evidence({
    project: "p",
    kind: "POLICY",
    source: "USER_INSTRUCTION",
    captured_at: now(),
    description: "Private object contract",
    artifact: { policy: "Only owner A may read object. B is unrelated." },
  }).id;
  const first = store.evidence({
    project: "p",
    kind: "HTTP",
    source: "TARGET_RESPONSE",
    captured_at: now(),
    description: "Owner baseline",
    artifact: {
      request: { account: "A", url: "https://example.com/objects/1" },
      response: {
        status: 200,
        body: { owner: "A", private: "controlled fixture" },
      },
    },
  }).id;
  const second = store.evidence({
    project: "p",
    kind: "HTTP",
    source: "TARGET_RESPONSE",
    captured_at: now(),
    description: "Non-owner comparison",
    artifact: {
      request: { account: "B", url: "https://example.com/objects/1" },
      response: {
        status: 200,
        body: { owner: "A", private: "controlled fixture" },
      },
    },
  }).id;
  const claims: Record<string, any> = {};
  for (const k of skills[skill].required_evidence)
    claims[k] = {
      value: "yes",
      evidence: k === "expected_rule" ? [policy] : [first, second],
      rationale: "Controlled comparison with policy and ownership fixture",
    };
  for (const k of skills[skill].false_positive_conditions)
    claims[k] = {
      value: "no",
      evidence: [policy, first, second],
      rationale: "Explicitly excluded by controlled fixture",
    };
  return {
    project: "p",
    finding: "f1",
    title: "Controlled boundary failure",
    skill: skill as any,
    endpoint: "https://example.com/objects/1",
    environment: "lab",
    accounts: ["A", "B"],
    claims,
    expected: "Account B should receive 403 for private owner A object.",
    actual: "Account B received controlled private object.",
    impact:
      "Exposure of one controlled private fixture; wider exposure not established.",
    reproduction: [
      "Create object as account A with sharing disabled.",
      "Request same object as unrelated account B.",
      "Compare returned protected fields with owner baseline.",
    ],
    remediation:
      "Enforce object ownership on the server before returning protected fields.",
    regression:
      "Assert unrelated account B receives 403 while owner A succeeds.",
    cvss: "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N",
  };
}
