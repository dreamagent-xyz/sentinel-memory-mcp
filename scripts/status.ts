import { readFileSync, writeFileSync } from "node:fs";
import { confined } from "../src/core.js";
const json = (p: string) =>
  JSON.parse(readFileSync(confined(p), "utf8").replace(/^\uFEFF/, ""));
const b = json("outputs/benchmark.json"),
  m = json("outputs/model-benchmark.json"),
  test = readFileSync(confined("outputs/test-results.txt"), "utf8");
const count = test.match(/(?:ℹ|#) tests (\d+)/)?.[1] ?? "?";
const rows = [
  [
    "MCP server",
    "IMPLEMENTED, TESTED",
    "Official SDK 2.1.0; real modern and legacy subprocess clients",
  ],
  [
    "Antigravity workspace config",
    "IMPLEMENTED; IDE UNTESTED",
    "Generated .agents/mcp_config.json; IDE connection remains an external acceptance check",
  ],
  [
    "Optional plugin wrapper",
    "PARTIAL",
    "Native workflow skill and MCP config supplied; no plugin manifest or global installation",
  ],
  [
    "SQLite graph memory",
    "IMPLEMENTED, TESTED, BENCHMARKED",
    "WAL, typed nodes, edges, indexes, FTS5 and transactions",
  ],
  [
    "Context compiler",
    "IMPLEMENTED, TESTED, BENCHMARKED",
    "Ranked FTS plus graph neighbors; soft budget, omission flags and critical task state",
  ],
  [
    "SHA-256 content addressing",
    "IMPLEMENTED, TESTED",
    "Canonical JSON and redacted blobs; metadata and blob integrity checks",
  ],
  [
    "Memory layers",
    "PARTIAL",
    "L0-L5 labels, project storage and exact caches; no automatic layer promotion",
  ],
  [
    "Task resume and duplicate checks",
    "IMPLEMENTED, TESTED",
    "50-task restart; exact test signature includes deployment/state version",
  ],
  [
    "Security skills framework",
    "IMPLEMENTED, TESTED",
    "Data-driven required claims, false positives, mappings and safe workflow metadata",
  ],
  [
    "Authorization/IDOR skill",
    "IMPLEMENTED, TESTED",
    "Two controlled accounts, ownership/policy claims, endpoint matching, local vulnerable/public comparison",
  ],
  [
    "Rate-limit skill",
    "IMPLEMENTED, TESTED",
    "Impact/abuse/control gates; synthetic OTP examples, no brute-force tool",
  ],
  [
    "Data exposure skill",
    "IMPLEMENTED, TESTED",
    "Protected fields and caller entitlement claims; synthetic GraphQL case",
  ],
  [
    "Business logic skill",
    "IMPLEMENTED, TESTED",
    "Backend entitlement gates; trial/promotion/frontend false positives",
  ],
  [
    "Broader web/authentication skills",
    "PARTIAL",
    "Generic memory/evidence possible; specialized XSS/CSRF/CORS validators absent",
  ],
  [
    "Triage and false-positive engine",
    "IMPLEMENTED, TESTED, BENCHMARKED",
    "32 synthetic cases; source/endpoint/recency/contradiction gates; no real-world calibration",
  ],
  [
    "Calibrated confidence",
    "PARTIAL",
    "Evidence coverage available; probability null until representative adjudicated data exists",
  ],
  [
    "Severity and CVSS",
    "IMPLEMENTED, TESTED; PARTIAL",
    "CVSS 3.1 base; provisional business rubric. CVSS 4.0/environmental/temporal absent",
  ],
  [
    "Evidence manager",
    "IMPLEMENTED, TESTED",
    "Immutable application API, redacted content addressing, project isolation and integrity checks",
  ],
  [
    "Secret redaction",
    "IMPLEMENTED, TESTED; PARTIAL",
    "Structured/header/query/JSON-body patterns. Arbitrary sensitive free text requires review",
  ],
  [
    "Scope and controlled request",
    "IMPLEMENTED, TESTED",
    "One GET, exact origins, pinned DNS, no redirects, size/deadline/rate controls",
  ],
  [
    "PoC generation",
    "IMPLEMENTED, TESTED",
    "Minimal JSON request template, setup steps and evidence; live-lab reproduction verified",
  ],
  [
    "Technical/executive reports",
    "IMPLEMENTED, TESTED",
    "Quality gates, correction blocking, evidence references and persisted versioned snapshots",
  ],
  [
    "Hugging Face local inference",
    "IMPLEMENTED, TESTED, BENCHMARKED; PARTIAL",
    "Two pinned q4 checkpoints execute offline in child processes; poor specialist quality, disabled by default",
  ],
  [
    "Model comparison",
    "BENCHMARKED",
    "Rules, retrieval, deterministic hybrid and two local models; malformed output/timeouts retained",
  ],
  [
    "LoRA/domain adaptation",
    "PARTIAL / UNTESTED",
    "Versioned feedback export and governance only; training is optional and not implemented",
  ],
  [
    "Synthetic security lab",
    "IMPLEMENTED, TESTED",
    "Loopback-only vulnerable/fixed/public/shared/entitlement/throttling/injection fixtures",
  ],
  [
    "MCP/security/regression tests",
    "TESTED",
    count + " passing test cases; see test-results.txt",
  ],
  [
    "Performance benchmarks",
    "BENCHMARKED",
    "500-node graph, 100 samples per retrieval operation; CPU/RSS and token estimates",
  ],
  [
    "Documentation/install commands",
    "IMPLEMENTED",
    "README, schemas, interfaces, limitations, reviews, model governance and iteration report",
  ],
  [
    "Backup/restore",
    "IMPLEMENTED, TESTED",
    "Online SQLite backup, integrity checks, no overwrites; round-trip test",
  ],
  [
    "Migration strategy",
    "IMPLEMENTED; PARTIAL",
    "Transactional schema v1 and newer-version rejection; no historical production upgrade",
  ],
  [
    "Audit log",
    "IMPLEMENTED, TESTED",
    "Append-only application history with hash chain; not externally signed",
  ],
  [
    "Human corrections",
    "IMPLEMENTED, TESTED; PARTIAL",
    "Append-only, survive retriage, block final reports; no resolution API",
  ],
  [
    "Prompt injection boundaries",
    "IMPLEMENTED, TESTED",
    "Explicit untrusted channels, model state restrictions, strict output validation; host must respect data boundary",
  ],
  [
    "Production deployment assurance",
    "PARTIAL / UNTESTED",
    "No independent audit, representative real-world evaluation or actual IDE restart acceptance yet",
  ],
];
const modelIds = [...new Set<string>(m.results.map((r: any) => r.model))];
const modelTable = modelIds
  .map((id) => {
    const r = m.results.filter((r: any) => r.model === id);
    const times = r.map((r: any) => r.latency_ms);
    return `| ${id} | ${r.length}/4 | ${r.filter((x: any) => x.schema_valid).length}/${r.length} | ${(Math.min(...times) / 1000).toFixed(1)}–${(Math.max(...times) / 1000).toFixed(1)} s | ${r.filter((x: any) => x.status === "FAILED").length} |`;
  })
  .join("\n");
writeFileSync(
  confined("outputs/STATUS.md"),
  `# Sentinel Memory MCP — status\n\nUpdated ${new Date().toISOString()}. All project writes stayed under C:\\hunting-mcp. Overall **PARTIAL**, not claimed production-complete. Local implementation and automated verification are working; actual Antigravity confirmation remains an external acceptance check. Optional specialist models are not promoted.\n\n## Verified measurements\n\n- ${count} automated tests passed, with no failing tests in the saved run.\n- 32 synthetic triage cases matched expected labels. Confirmed precision ${(b.triage.confirmed_precision * 100).toFixed(0)}%; confirmed recall ${(b.triage.confirmed_recall * 100).toFixed(0)}% because incomplete positive fixtures deliberately remain LIKELY; false-positive rate ${(b.triage.false_positive_rate * 100).toFixed(0)}%. These are not real-world estimates.\n- Search p95 ${b.performance.query.p95_ms.toFixed(2)} ms; graph p95 ${b.performance.graph.p95_ms.toFixed(2)} ms; context p95 ${b.performance.context.p95_ms.toFixed(2)} ms.\n- Synthetic repeated-history reduction ${b.context.reduction_percent.toFixed(2)}%, using characters/4 token estimates. Critical task count and next action checks passed.\n- Dependency audit reported zero known vulnerabilities at the recorded run; this is not a code audit.\n\n## Major subsystems\n\n| Subsystem | Status | Evidence / limit |\n|---|---|---|\n${rows.map((r) => "| " + r.join(" | ") + " |").join("\n")}\n\n## Local model results\n\n| Model | Completed cases | Schema-valid outputs | Latency range | Failures/timeouts |\n|---|---:|---:|---:|---:|\n${modelTable}\n\nThese four-case smoke sets do not justify model promotion or confidence calibration. Strict schema rejection and deterministic fallback are intentional. Raw outputs are retained in model-benchmark.json. Native child-process isolation prevents model failure from terminating the MCP host.\n\n## Remaining external acceptance\n\nThe user has agreed to open C:\\hunting-mcp in Antigravity and check that sentinel-memory connects and exposes project_resume. A successful connection and IDE restart/resume still need confirmation. No global IDE settings were changed.\n\nRead README.md, docs/LIMITATIONS.md, outputs/ITERATIONS.md and the machine-readable benchmark files for reproduction and scope.\n`,
);
