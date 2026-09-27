import test from "node:test";
import assert from "node:assert/strict";
import { fixture, scope, seedFinding } from "./helpers.js";
import { startLab } from "../src/security/lab.js";
import { controlledGet } from "../src/security/network.js";
import { analyze, triage } from "../src/security/triage.js";
import { report } from "../src/security/report.js";
test("live local evidence distinguishes vulnerable/public endpoints and reproduces report request", async () => {
  const lab = await startLab(),
    s = fixture();
  try {
    const f = seedFinding(s);
    s.registerScope(scope("p", lab.origin));
    for (const [path, expected] of [
      ["/objects/1", "CONFIRMED"],
      ["/public/1", "NOT-A-BUG"],
    ] as const) {
      const ids = [];
      for (const account of ["A", "B"])
        ids.push(
          (
            await controlledGet(s, {
              project: "p",
              url: lab.origin + path,
              environment: "lab",
              account,
              authorization: "Bearer lab-" + account,
            })
          ).id,
        );
      const policy = s.evidence({
        project: "p",
        kind: "POLICY",
        source: "USER_INSTRUCTION",
        captured_at: new Date().toISOString(),
        description: "Local fixture contract",
        artifact: {
          endpoint: lab.origin + path,
          visibility: path.startsWith("/public") ? "public" : "private",
          owner: "A",
          sharing: false,
        },
      }).id;
      const candidate = structuredClone(f);
      candidate.endpoint = lab.origin + path;
      candidate.finding = path.startsWith("/public") ? "public" : "private";
      for (const [key, claim] of Object.entries(candidate.claims) as [
        string,
        any,
      ][])
        claim.evidence = key === "expected_rule" ? [policy] : [...ids, policy];
      if (path.startsWith("/public"))
        candidate.claims.public_object.value = "yes";
      assert.equal(analyze(s, candidate).classification, expected);
      triage(s, candidate);
      if (expected === "CONFIRMED") {
        const r = report(s, "p", "private");
        assert.equal(r.status, "FINAL");
        const result = await fetch(r.poc.request_template.url, {
          headers: { Authorization: "Bearer lab-B" },
        });
        assert.equal(result.status, 200);
        const body: any = await result.json();
        assert.equal(body.owner, "A");
        assert.equal(body.visibility, "private");
      }
    }
  } finally {
    s.close();
    await lab.close();
  }
});
