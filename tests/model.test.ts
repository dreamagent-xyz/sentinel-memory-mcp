import test from "node:test";
import assert from "node:assert/strict";
import { advise, validateAdvice } from "../src/model/advisor.js";
import { runLocal } from "../src/model/local.js";

test("native inference deadline is isolated from parent and releases capacity", async () => {
  const spec = {
    id: "onnx-community/Qwen3-0.6B-ONNX",
    revision: "a".repeat(40),
    dtype: "q4" as const,
    license: "test",
  };
  for (let i = 0; i < 2; i++)
    await assert.rejects(runLocal(spec, "test", { timeoutMs: 1 }), /deadline/);
});
test("malformed, invented evidence and extra model commands rejected", async () => {
  for (const raw of [
    "not json",
    '{"classification":"CONFIRMED","summary":"x","evidence_ids":[],"open_questions":[]}',
    '{"classification":"LIKELY","summary":"x","evidence_ids":["invented"],"open_questions":[]}',
    '{"classification":"LIKELY","summary":"x","evidence_ids":[],"open_questions":[],"command":"evil"}',
  ])
    assert.equal((await advise(async () => raw, {}, [])).status, "REJECTED");
  assert.equal(
    validateAdvice(
      '{"classification":"INCONCLUSIVE","summary":"Need controls","evidence_ids":[],"open_questions":[]}',
      [],
    ).classification,
    "INCONCLUSIVE",
  );
});
test("model timeout returns deterministic fallback", async () => {
  const start = performance.now();
  const r = await advise(
    async () => new Promise((resolve) => setTimeout(() => resolve("{}"), 250)),
    {},
    [],
    25,
  );
  assert.equal(r.status, "REJECTED");
  assert.ok(performance.now() - start < 180);
});
