import test from "node:test";
import assert from "node:assert/strict";
import { fixture, seedFinding } from "./helpers.js";
import { analyze } from "../src/security/triage.js";
import { cvss } from "../src/security/severity.js";
test("private object confirmed; public/shared/admin lookalikes rejected", () => {
  const s = fixture();
  try {
    const f = seedFinding(s);
    assert.equal(analyze(s, f).classification, "CONFIRMED");
    for (const k of ["public_object", "shared_object", "admin_expected"]) {
      const copy = structuredClone(f);
      copy.claims[k].value = "yes";
      assert.equal(analyze(s, copy).classification, "NOT-A-BUG");
    }
    delete f.claims.ownership_established;
    assert.equal(analyze(s, f).classification, "LIKELY");
  } finally {
    s.close();
  }
});
test("unrelated endpoint evidence cannot confirm a finding", () => {
  const s = fixture();
  try {
    const f = seedFinding(s);
    f.endpoint = "https://example.com/objects/another";
    assert.equal(analyze(s, f).classification, "INCONCLUSIVE");
  } finally {
    s.close();
  }
});
test("model supplied evidence cannot certify objective policy", () => {
  const s = fixture();
  try {
    const f = seedFinding(s);
    for (const claim of Object.values(f.claims) as any[])
      claim.evidence = claim.evidence.map((eid: string) => {
        const e = s.getEvidence("p", eid);
        return s.evidence({
          project: "p",
          kind: e.kind,
          source: "MODEL_OUTPUT",
          description: e.description,
          captured_at: e.captured,
          artifact: e.artifact,
        }).id;
      });
    assert.equal(analyze(s, f).classification, "INCONCLUSIVE");
  } finally {
    s.close();
  }
});
test("CVSS published examples and zero impact", () => {
  assert.equal(cvss("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H").score, 9.8);
  assert.equal(cvss("CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N").score, 6.5);
  assert.equal(cvss("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N").score, 0);
  assert.throws(() => cvss("CVSS:3.1/AV:X/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"));
});
test("denied HTTP access cannot be confirmed by asserted claims", () => {
  const s = fixture();
  try {
    const f = seedFinding(s);
    for (const c of Object.values(f.claims) as any[])
      c.evidence = c.evidence.map((eid: string) => {
        const e = s.getEvidence("p", eid);
        if (e.kind !== "HTTP" || e.artifact.request.account !== "B") return eid;
        return s.evidence({
          project: "p",
          kind: "HTTP",
          source: "TARGET_RESPONSE",
          captured_at: e.captured,
          description: "Denied response",
          artifact: {
            ...e.artifact,
            response: { status: 403, body: { error: "forbidden" } },
          },
        }).id;
      });
    assert.equal(analyze(s, f).classification, "INCONCLUSIVE");
  } finally {
    s.close();
  }
});
