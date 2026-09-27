import { snapshot } from "../src/storage/maintenance.js";
import { Store } from "../src/storage/store.js";
import { confined, directory } from "../src/core.js";
import { writeFileSync } from "node:fs";
const [command, source, destination] = process.argv.slice(2);
if (command === "backup" || command === "restore") {
  if (!source || !destination)
    throw new Error(
      "Usage: maintenance backup|restore <source db> <new destination db>; both inside project",
    );
  console.log(await snapshot(source, destination));
} else if (command === "export-feedback") {
  if (!source || !destination)
    throw new Error("Usage: maintenance export-feedback <database> <project>");
  const s = new Store(source);
  try {
    s.project(destination);
    const rows = s.db
      .prepare(
        "SELECT f.*,d.input,d.result FROM feedback f JOIN decisions d ON d.project=f.project AND d.finding=f.finding AND d.version=f.decision_version WHERE f.project=? ORDER BY f.id",
      )
      .all(destination);
    directory("outputs");
    writeFileSync(
      confined("outputs/training-candidates.jsonl"),
      rows
        .map((r) => JSON.stringify({ ...r, status: "REQUIRES_OFFLINE_REVIEW" }))
        .join("\n"),
    );
    console.log(
      "Exported " +
        rows.length +
        " candidates. No model weights or defaults changed.",
    );
  } finally {
    s.close();
  }
} else throw new Error("Commands: backup, restore, export-feedback");
