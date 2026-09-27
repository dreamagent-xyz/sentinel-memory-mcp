import { writeFileSync } from "node:fs";
import { confined } from "../src/core.js";
import { fixture, seedFinding } from "../tests/helpers.js";
import { cases } from "./cases.js";
import { analyze } from "../src/security/triage.js";
// Retrieval baseline uses separate exemplar descriptions and never case IDs.
const exemplars = [
  {
    text: "private cross user owner unauthorized protected leak",
    label: "CONFIRMED",
  },
  { text: "public profile intentionally public", label: "NOT-A-BUG" },
  { text: "shared organization resource sharing", label: "NOT-A-BUG" },
  { text: "administrator privilege expected admin", label: "NOT-A-BUG" },
  { text: "premium backend bypass entitlement", label: "CONFIRMED" },
  { text: "frontend label mismatch cosmetic", label: "NOT-A-BUG" },
  {
    text: "missing unestablished untested absent unknown",
    label: "INCONCLUSIVE",
  },
  { text: "otp abuse demonstrated feasible", label: "CONFIRMED" },
];
const s = fixture();
try {
  for (let i = 0; i < exemplars.length; i++)
    s.putNode({
      project: "p",
      entity: "example" + i,
      type: "OBSERVATION",
      state: "OBSERVATION",
      summary: exemplars[i].text,
      content: { label: exemplars[i].label },
      layer: "L3",
      provenance: {
        source: "USER_INSTRUCTION",
        reference: "separate synthetic reference corpus",
      },
    });
  const results = cases.map((c) => {
    const f = seedFinding(s, c.skill);
    if (c.change) f.claims[c.change].value = c.value;
    const started = performance.now();
    const rule = analyze(s, f).classification;
    const ruleMs = performance.now() - started;
    const t = performance.now(),
      match = s.search("p", c.name, 1)[0];
    const retrieved = match
      ? s.node("p", match.id).content.label
      : "INCONCLUSIVE";
    return {
      id: c.id,
      positive: c.positive,
      expected: c.expected,
      rules: rule,
      retrieval: retrieved,
      hybrid: rule,
      rules_ms: ruleMs,
      retrieval_ms: performance.now() - t,
    };
  });
  const summarize = (key: "rules" | "retrieval" | "hybrid") => {
    const confirmed = results.filter((r) => r[key] === "CONFIRMED");
    return {
      accuracy:
        results.filter((r) => r[key] === r.expected).length / results.length,
      confirmed_precision: confirmed.length
        ? confirmed.filter((r) => r.positive).length / confirmed.length
        : null,
      confirmed_recall:
        confirmed.filter((r) => r.positive).length /
        results.filter((r) => r.positive).length,
    };
  };
  writeFileSync(
    confined("outputs/baseline-benchmark.json"),
    JSON.stringify(
      {
        dataset:
          "Synthetic fixtures; retrieval-only similarity is deliberately not an authority for confirmation",
        rules: summarize("rules"),
        retrieval_only: summarize("retrieval"),
        hybrid: summarize("hybrid"),
        hybrid_policy:
          "Deterministic verdict with retrieved context; model can only add advisory questions. It cannot improve or degrade verdict by design.",
        results,
      },
      null,
      2,
    ),
  );
} finally {
  s.close();
}
