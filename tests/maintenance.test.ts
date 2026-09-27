import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { snapshot } from "../src/storage/maintenance.js";
import { Store } from "../src/storage/store.js";
test("WAL-safe snapshot and restore preserve durable state and refuse overwrite", async () => {
  const key = randomUUID(),
    source = "work/source-" + key + ".sqlite",
    target = "work/backup-" + key + ".sqlite",
    restored = "work/restored-" + key + ".sqlite";
  const s = new Store(source);
  s.createProject("p", "Backup");
  s.putTask({
    project: "p",
    task: "t",
    status: "OPEN",
    summary: "Resume after restore",
    next_actions: ["Verify"],
  });
  try {
    assert.equal((await snapshot(source, target)).verified, true);
    await assert.rejects(snapshot(source, target), /exists/);
    await snapshot(target, restored);
    const r = new Store(restored);
    try {
      assert.equal(r.tasks("p")[0].summary, "Resume after restore");
      assert.ok(r.verifyAudit());
    } finally {
      r.close();
    }
  } finally {
    s.close();
  }
});
