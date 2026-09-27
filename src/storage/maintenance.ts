import { backup, DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { confined, directory } from "../core.js";
import { Store } from "./store.js";
export async function snapshot(source: string, destination: string) {
  const from = confined(source),
    to = confined(destination);
  if (!existsSync(from)) throw new Error("Source does not exist");
  if (existsSync(to))
    throw new Error("Destination exists; snapshots never overwrite");
  directory(dirname(to));
  const db = new DatabaseSync(from, { readOnly: true });
  try {
    if (
      (db.prepare("PRAGMA integrity_check").get() as any).integrity_check !==
      "ok"
    )
      throw new Error("SQLite integrity check failed");
    await backup(db, to);
  } finally {
    db.close();
  }
  const verify = new Store(to);
  try {
    if (!verify.verifyAudit()) throw new Error("Audit integrity check failed");
    for (const e of verify.db
      .prepare("SELECT project,id FROM evidence")
      .all() as any[])
      verify.getEvidence(e.project, e.id);
  } finally {
    verify.close();
  }
  return { source: from, destination: to, verified: true };
}
