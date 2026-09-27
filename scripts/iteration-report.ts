import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { confined } from "../src/core.js";
const iterations = [
  [
    "Protocol persistence",
    "SQL INSERT placeholders differed from table arity.",
    "Correct column arity should allow evidence and memory tool calls in both protocol eras.",
    "Aligned INSERT values with schema.",
    "SQLite/native runtime changes still require pinned regression testing.",
  ],
  [
    "Graph context recovery",
    "Keyword retrieval omitted relevant graph neighbors and corrections.",
    "Bounded graph expansion and correction surfacing should restore security context.",
    "Expand top matches through graph edges; surface corrections, totals and omissions.",
    "Soft context budgets and bounded retrieval can omit lower-ranked history.",
  ],
  [
    "False confirmation",
    "Unrelated endpoints and model-authored evidence satisfied generic gates.",
    "Endpoint/account/source/recency matching should prevent these confirmations.",
    "Require operator policy, admissible observations, unique content and two-account authorization comparison.",
    "Analyst assertions still need expert semantic review.",
  ],
  [
    "Report and redaction",
    "Reports ignored human corrections; JSON body strings bypassed recursive redaction.",
    "Corrections must block final reports; parse JSON bodies before redacting.",
    "Added correction gate, JSON string redaction and secret-assignment patterns.",
    "Arbitrary personal data and obfuscated secrets need manual review.",
  ],
  [
    "Model deadline",
    "An unresolved generator could block indefinitely.",
    "Bounded waits must return deterministic fallback.",
    "Timeout and strict JSON/evidence validation.",
    "Native allocations require separate process isolation; see iteration 11.",
  ],
  [
    "Temporal trust and integrity",
    "Cached authorization outlived expiry; model memory could claim fact; metadata hash not checked.",
    "Expiry-aware caching, epistemic guard and metadata integrity checks prevent these failures.",
    "Added all three guards and regression cases.",
    "Whole-chain rewriting by a local administrator is outside hash-chain guarantees.",
  ],
  [
    "Offline model cache",
    "Hub-ID offline lookup failed to locate revision-keyed tokenizer metadata.",
    "Loading the absolute pinned revision directory should work without network access.",
    "Use confined revision directory for normal inference.",
    "Model quality and latency remain poor; not promoted.",
  ],
  [
    "Scope prohibition interpretation",
    "Unknown free-form prohibitions were ignored.",
    "Unknown restrictions should block active requests.",
    "Fail closed on unrecognized restrictions and recheck scope after DNS lookup.",
    "No path-specific authorization language yet; operator must provide safe exact scope.",
  ],
  [
    "Contradictory HTTP evidence",
    "Successful-operation claims could override a 403 response.",
    "Transport observations must agree with the claimed successful operation.",
    "Reject unsuccessful HTTP/test observations for confirmation.",
    "Other semantic contradictions may require analyst review.",
  ],
  [
    "Correction persistence",
    "Retriggering triage created a version that bypassed an older correction.",
    "Human corrections must survive later decision versions.",
    "Block final reports and flag resume across all correction history.",
    "Correction-resolution workflow is not implemented; conservative manual review remains required.",
  ],
  [
    "Native model isolation",
    "Benchmark process exited during a native inference worker timeout.",
    "A child process should contain native exits and enforce deadlines.",
    "Replaced worker_threads with hidden forked processes and IPC; reran offline benchmark.",
    "Native RSS is measured but not a hard OS memory quota.",
  ],
];
const metric = (n: number, phase: string) => {
  if (n === 7 || n === 11) {
    const path =
      phase === "after"
        ? n === 7
          ? "outputs/validation/iteration-11-before.json"
          : "outputs/model-benchmark.json"
        : `outputs/validation/iteration-${n}-before.json`;
    const data = JSON.parse(
      readFileSync(confined(path), "utf8").replace(/^\uFEFF/, ""),
    );
    const results = data.results;
    return `records=${results.length}/8, inference_returned=${results.filter((r: any) => r.status === "RAN").length}, failures_or_timeouts=${results.filter((r: any) => r.status === "FAILED").length}, schema_valid=${results.filter((r: any) => r.schema_valid).length}; ${path}. Different generation limits apply; not a controlled latency comparison.`;
  }
  const file = confined(`outputs/validation/iteration-${n}-${phase}.txt`);
  if (!existsSync(file)) return "See model JSON/runtime experiment";
  const text = readFileSync(file, "utf8");
  return ["tests", "pass", "fail", "duration_ms"]
    .map(
      (k) =>
        k +
        "=" +
        (text.match(new RegExp("(?:ℹ|#) " + k + " ([0-9.]+)"))?.[1] ??
          "unavailable"),
    )
    .join(", ");
};
const sections = iterations.map(
  (x, i) =>
    `## Iteration ${i + 1}: ${x[0]}\n\nProblem/root cause: ${x[1]}\n\nHypothesis: ${x[2]}\n\nImplementation: ${x[3]}\n\nBefore: ${metric(i + 1, "before")}\n\nAfter: ${metric(i + 1, "after")}\n\nRegression evidence: outputs/validation/iteration-${i + 1}-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.\n\nDecision: KEEP the guard/fix. Do not promote either local model.\n\nRemaining weakness: ${x[4]}\n`,
);
writeFileSync(
  confined("outputs/ITERATIONS.md"),
  "# Measured hardening iterations\n\nTests were added and run before fixes. Durations are whole-suite wall time and include concurrent machine activity; they are not isolated speedup estimates. Model failures are retained rather than converted into successful accuracy numbers.\n\n" +
    sections.join("\n"),
);
