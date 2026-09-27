import test from "node:test";
import assert from "node:assert/strict";
import { fixture, seedFinding } from "./helpers.js";
import { triage } from "../src/security/triage.js";
import { report } from "../src/security/report.js";
import { redact } from "../src/core.js";
test("reports include reproducible setup and evidence and fail draft gate", () => {
  const s = fixture();
  try {
    const f = seedFinding(s);
    triage(s, f);
    const r = report(s, "p", "f1");
    assert.equal(r.status, "FINAL");
    for (const term of [
      "Environment",
      "Test accounts",
      "Reproduction steps",
      "Evidence",
      "Remediation",
      "Regression test",
    ])
      assert.ok(r.technical.includes(term));
    f.reproduction = [];
    triage(s, f);
    assert.equal(report(s, "p", "f1").status, "DRAFT / NEEDS VALIDATION");
  } finally {
    s.close();
  }
});
test("human correction prevents stale final report", () => {
  const s = fixture();
  try {
    triage(s, seedFinding(s));
    s.feedback(
      "p",
      "f1",
      "NOT-A-BUG",
      "Intentional sharing contract found",
      "operator",
    );
    assert.equal(report(s, "p", "f1").status, "DRAFT / NEEDS VALIDATION");
  } finally {
    s.close();
  }
});
test("redact JSON HTTP bodies and free-text secret assignments", () => {
  const input = {
    body: '{"access_token":"supersecret","nested":{"password":"mypass"}}',
    log: "api_key=abcde&otp=123456",
  };
  const output = JSON.stringify(redact(input));
  for (const secret of ["supersecret", "mypass", "abcde", "123456"])
    assert.ok(!output.includes(secret));
});
test("retriage cannot erase an unresolved human correction", () => {
  const s = fixture();
  try {
    const f = seedFinding(s);
    triage(s, f);
    s.feedback(
      "p",
      "f1",
      "NOT-A-BUG",
      "Sharing behavior was documented",
      "operator",
    );
    triage(s, f);
    assert.equal(report(s, "p", "f1").status, "DRAFT / NEEDS VALIDATION");
  } finally {
    s.close();
  }
});
