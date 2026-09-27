import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Store } from "../src/storage/store.js";
import { fixture, seedFinding } from "./helpers.js";
import { context } from "../src/memory/context.js";
import { triage } from "../src/security/triage.js";
test("50 tasks recover after database restart and changed state requires retest", () => {
  const path = "work/resume-" + randomUUID() + ".sqlite";
  let s = new Store(path);
  s.createProject("p", "Resume");
  const sig = {
    method: "GET",
    endpoint: "/objects/{id}",
    auth_context: "B",
    ownership: "A",
    test_type: "authorization",
    state_version: "release1",
  };
  for (let i = 0; i < 50; i++)
    s.putTask({
      project: "p",
      task: "t" + i,
      status: i === 49 ? "OPEN" : "DONE",
      summary: "Task " + i,
      next_actions: i === 49 ? ["Validate owner boundary"] : [],
      signature: sig,
    });
  s.close();
  s = new Store(path);
  try {
    const p = context(s, "p");
    assert.equal(p.completed_count, 49);
    assert.equal(p.last_task.task, "t49");
    assert.deepEqual(p.next_actions, ["Validate owner boundary"]);
    assert.equal(s.duplicate("p", sig).previously_tested, true);
    assert.equal(
      s.duplicate("p", { ...sig, state_version: "release2" }).previously_tested,
      false,
    );
  } finally {
    s.close();
  }
});
test("context includes relevant graph neighbors and surfaces human correction", () => {
  const s = fixture();
  try {
    const input = (entity: string, summary: string) => ({
      project: "p",
      entity,
      type: "OBSERVATION",
      state: "OBSERVATION",
      summary,
      provenance: { source: "USER_INSTRUCTION", reference: "test" },
    });
    const a = s.putNode(input("endpoint", "invoice authorization")),
      b = s.putNode(input("boundary", "Owner A and unrelated B"));
    s.relate("p", a.id, "SUPPORTED_BY", b.id);
    const f = seedFinding(s);
    triage(s, f);
    s.feedback(
      "p",
      "f1",
      "FIXED",
      "Ownership check deployed; verify regression",
      "operator",
    );
    const c = context(s, "p", "invoice");
    assert.ok(c.memories.some((n: any) => n.entity === "boundary"));
    assert.equal(c.findings[0].classification, "NEEDS-MANUAL-REVIEW");
    assert.equal(c.corrections[0].correction, "FIXED");
  } finally {
    s.close();
  }
});
