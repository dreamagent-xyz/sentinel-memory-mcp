import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers.js";
import { hash, redact, confined } from "../src/core.js";
import { context } from "../src/memory/context.js";
test("canonical hashing, type distinction and path containment", () => {
  assert.equal(hash({ a: 1, b: 2 }), hash({ b: 2, a: 1 }));
  assert.notEqual(hash("1"), hash(1));
  assert.notEqual(hash([1, 2]), hash([2, 1]));
  assert.throws(() => hash(NaN));
  assert.throws(() => confined("../outside"));
});
test("redaction preserves structure", () => {
  assert.deepEqual(
    redact({
      Authorization: "Bearer secret",
      nested: { password: "p", otp: "123456" },
    }),
    {
      Authorization: "[REDACTED]",
      nested: { password: "[REDACTED]", otp: "[REDACTED]" },
    },
  );
  assert.ok(!redact("GET /?token=secret\nCookie: value").includes("secret"));
});
test("versioned memory, dedupe, current-only search, graph isolation, audit", () => {
  const s = fixture();
  try {
    const n = {
      project: "p",
      entity: "end",
      type: "ENDPOINT",
      state: "OBSERVATION",
      summary: "vulnerable invoice",
      content: { path: "/invoices/1" },
      provenance: { source: "TARGET_RESPONSE", reference: "fixture" },
    };
    const a = s.putNode(n),
      b = s.putNode(n);
    assert.equal(a.id, b.id);
    assert.equal(b.deduplicated, true);
    const c = s.putNode({ ...n, state: "FIXED", summary: "fixed invoice" });
    assert.notEqual(a.id, c.id);
    assert.equal(s.search("p", "vulnerable").length, 0);
    assert.equal(s.search("other", "invoice").length, 0);
    assert.throws(() => s.relate("other", a.id, "FIXED_BY", c.id));
    s.relate("p", a.id, "FIXED_BY", c.id);
    assert.equal(s.graph("p", a.id).nodes.length, 2);
    assert.equal(s.verifyAudit(), true);
    const before = context(s, "p");
    s.putTask({
      project: "p",
      task: "t",
      status: "OPEN",
      summary: "next",
      next_actions: ["Check regression"],
    });
    const after = context(s, "p");
    assert.ok(after.revision > before.revision);
    assert.equal(after.last_task.task, "t");
  } finally {
    s.close();
  }
});
