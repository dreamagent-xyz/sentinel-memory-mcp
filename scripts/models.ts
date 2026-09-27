import { writeFileSync } from "node:fs";
import { candidates, runLocal, type ModelSpec } from "../src/model/local.js";
import { directory, confined } from "../src/core.js";
directory("models");
directory("outputs");
const manifest: ModelSpec[] = [];
for (const id of candidates) {
  const response = await fetch("https://huggingface.co/api/models/" + id);
  if (!response.ok)
    throw new Error("Model metadata unavailable: " + response.status);
  const metadata: any = await response.json();
  manifest.push({
    id,
    revision: metadata.sha,
    dtype: "q4",
    license: metadata.cardData?.license ?? "See model card",
  });
}
writeFileSync(
  confined("models/manifest.json"),
  JSON.stringify(manifest, null, 2),
);
const results = [];
for (const spec of manifest) {
  console.log("Testing " + spec.id + " at " + spec.revision);
  try {
    const result = await runLocal(
      spec,
      'Return only JSON: {"classification":"INCONCLUSIVE","summary":"Insufficient evidence","evidence_ids":[],"open_questions":["Who owns the object?"]}',
      { download: true, timeoutMs: 300000, tokens: 100 },
    );
    results.push({ spec, status: "RAN", ...result });
    console.log(JSON.stringify(results.at(-1)));
  } catch (e) {
    results.push({ spec, status: "FAILED", error: String(e) });
    console.log(String(e));
  }
  writeFileSync(
    confined("outputs/model-smoke.json"),
    JSON.stringify(results, null, 2),
  );
}
