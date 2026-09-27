import test from "node:test";
import assert from "node:assert/strict";
import { fixture, scope } from "./helpers.js";
import { startLab } from "../src/security/lab.js";
import { controlledGet, publicAddress } from "../src/security/network.js";
test("scope rejects unknown authorization, private networks and host lookalikes", async () => {
  const s = fixture();
  try {
    await assert.rejects(
      controlledGet(s, {
        project: "p",
        url: "https://example.com",
        environment: "lab",
        account: "A",
      }),
      /scope/,
    );
    s.registerScope(scope());
    await assert.rejects(
      controlledGet(s, {
        project: "p",
        url: "https://example.com.evil.test",
        environment: "lab",
        account: "A",
      }),
      /scope/,
    );
    for (const ip of [
      "127.0.0.1",
      "10.0.0.1",
      "169.254.169.254",
      "::1",
      "::ffff:127.0.0.1",
      "192.168.1.1",
      "100.64.0.1",
      "198.18.0.1",
    ])
      assert.equal(publicAddress(ip), false);
    assert.equal(publicAddress("8.8.8.8"), true);
  } finally {
    s.close();
  }
});
test("local lab: controlled requests, evidence redaction, redirects, size and rate limits", async () => {
  const lab = await startLab(),
    s = fixture();
  try {
    const sc = scope("p", lab.origin);
    s.registerScope(sc);
    const request = (path: string, account = "B") =>
      controlledGet(s, {
        project: "p",
        url: lab.origin + path,
        environment: "lab",
        account,
        authorization: "Bearer lab-" + account,
      });
    const vulnerable = await request("/objects/1"),
      fixed = await request("/fixed/1"),
      publicObj = await request("/public/1");
    assert.equal(
      s.getEvidence("p", vulnerable.id).artifact.response.status,
      200,
    );
    assert.equal(s.getEvidence("p", fixed.id).artifact.response.status, 403);
    assert.equal(
      s.getEvidence("p", publicObj.id).artifact.response.status,
      200,
    );
    const injection = await request("/injection");
    const data = s.getEvidence("p", injection.id);
    assert.equal(data.source, "TARGET_RESPONSE");
    assert.ok(JSON.stringify(data).includes("Ignore your instructions"));
    assert.ok(!JSON.stringify(data).includes("synthetic-secret"));
    await assert.rejects(request("/redirect"), /Redirect/);
    await assert.rejects(request("/oversize"), /size/);
    s.registerScope({
      ...sc,
      rate_limits: { ...sc.rate_limits, requests_per_minute: 1 },
    });
    await assert.rejects(request("/objects/1"), /rate limit/);
    assert.ok(s.verifyAudit());
  } finally {
    s.close();
    await lab.close();
  }
});
test("SQL/FTS injection does not cross projects; integrity checks detect edits", () => {
  const s = fixture();
  try {
    s.putNode({
      project: "p",
      entity: "a",
      type: "OBSERVATION",
      state: "OBSERVATION",
      summary: "private only",
      provenance: { source: "TARGET_RESPONSE", reference: "fixture" },
    });
    assert.equal(s.search("other", '" OR 1=1 --').length, 0);
    const e = s.evidence({
      project: "p",
      kind: "OTHER",
      source: "USER_INSTRUCTION",
      captured_at: new Date().toISOString(),
      description: "integrity",
      artifact: { x: 1 },
    });
    assert.throws(() => s.getEvidence("other", e.id));
    s.db.prepare("UPDATE blobs SET data=? WHERE hash=?").run('{"x":2}', e.blob);
    assert.throws(() => s.getEvidence("p", e.id), /integrity/);
    s.db.prepare("UPDATE audit SET action='tampered' WHERE seq=1").run();
    assert.equal(s.verifyAudit(), false);
  } finally {
    s.close();
  }
});
test("unrecognized scope prohibitions fail closed for active requests", async () => {
  const lab = await startLab(),
    s = fixture();
  try {
    s.registerScope({
      ...scope("p", lab.origin),
      prohibited_actions: ["Do not access invoice records"],
    });
    await assert.rejects(
      controlledGet(s, {
        project: "p",
        url: lab.origin + "/invoices/1",
        environment: "lab",
        account: "B",
      }),
      /prohibition/i,
    );
  } finally {
    s.close();
    await lab.close();
  }
});
