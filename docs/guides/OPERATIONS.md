# Sentinel Memory MCP

Persistent, evidence-first security research memory for Google Antigravity. All project files, databases, dependency caches, model weights and test artifacts are contained in `C:\hunting-mcp`.

This is a working local stdio server, with SQLite graph memory, conservative triage, a controlled local lab, reports, and optional Hugging Face CPU inference. It is **not yet certified for production deployment**. Read `outputs/STATUS.md` and `docs/LIMITATIONS.md` for verified capabilities and outstanding limits.

## Run

Requires Node.js 24.14 or newer. Dependencies are installed and locked. The startup command works from any current directory:

```powershell
Set-Location C:\hunting-mcp
npm ci
npm run build
node dist/scripts/configure.js
npm start
```

`npm start` waits for MCP messages on stdin; it is not an interactive shell. Diagnostic warnings go to stderr. Close stdin or press Ctrl+C to stop it. The Node 24 SQLite API carries an experimental warning; the storage tests exercise the actual installed runtime.

## Antigravity

Open **C:\hunting-mcp** as your Antigravity workspace. The generated `.agents/mcp_config.json` defines `sentinel-memory` with absolute executable, server and database paths. Refresh MCP servers. The same configuration is supplied at `antigravity/mcp_config.json` for inspection. No global IDE configuration was changed.

Ask the IDE to list `security_skills`, create a project with `project_open`, and call `project_resume` for that project. Use the included `.agents/skills/sentinel-memory/SKILL.md` workflow. Tools are grouped into 20 named operations, with four resource templates and six reusable prompts. Tool names use underscores for broad client compatibility.

The installed official MCP SDK is `@modelcontextprotocol/server` **2.1.0**. Real client subprocess tests negotiate both modern 2026-07-28 and legacy protocol behavior. These tests do not substitute for an actual Antigravity UI connection check.

## Authorization and research workflow

1. `project_open`: choose a project ID. All reads and writes require that ID.
2. `scope_register`: record authorization supplied by the assessment owner. Include exact origins/domains, environments, controlled account IDs, prohibited actions, limits, expiry and authorization reference. Do not invent permission. Antigravity should ask for operator approval of scope registration and active requests.
3. `task_update` and `memory_store`: preserve structured observations, hypotheses, decisions and next actions, with provenance. Nodes retain every version; content blobs deduplicate canonical JSON after redaction.
4. `evidence_store`: import redacted HTTP/policy/test artifacts, or use `security_controlled_get` for one bounded authorized request. Arbitrary free text and screenshots require manual sensitive-data review.
5. `security_skills`: consult the evidence requirements for authorization, rate limits, business logic or data exposure. Record each claim as yes/no/unknown, with evidence IDs and rationale.
6. `security_triage`: evaluate claims. Missing, stale, unrelated, contradictory or model-authored evidence cannot confirm a finding. A successful HTTP response alone is insufficient. Claimed impact still requires analyst judgment.
7. `security_severity`: calculate an explicitly supplied CVSS 3.1 base vector. `security_report` generates technical/executive reports and a request template. A missing critical gate produces DRAFT. Reports are saved as versioned graph nodes and returned as text/JSON.
8. `finding_correct`: append a human correction. Existing decisions remain immutable history. An unresolved correction blocks final reports and is surfaced on resume. Later decisions require a fresh review; simply repeating a decision is not a valid way to resolve a correction.
9. `project_resume`: reconstruct scope, latest task, findings, corrections, next actions and relevant graph context. `task_check_duplicate` includes a deployment/state version so changes request retesting.

See `docs/SCHEMAS.md` for concrete payloads and `src/schema.ts` for complete validated schemas.

## Verify and benchmark

```powershell
npm test
npm run benchmark
node dist/benchmarks/baselines.js
node dist/src/security/lab.js
```

The lab binds only to `127.0.0.1` on a dynamic port and uses synthetic data. Its controlled accounts are `Bearer lab-A` and `Bearer lab-B`. It includes private broken/fixed objects, public and shared objects, premium entitlement examples, OTP throttling examples, GraphQL overfetch, redirects, oversized responses and an injection fixture. It does not send email, charge money, or use real credentials.

`outputs/benchmark.json` contains measured latency, synthetic triage precision/recall, context reduction estimates, retrieval results and process resources. Synthetic cases are transparent engineering fixtures, not a representative real-world accuracy claim. Context token counts use a characters/4 estimate. Raw measurement logs and all regression-first iteration evidence are in `work/`.

## Local models

Two pinned HF checkpoints are downloaded into `models/cache/`: Qwen3 0.6B and SmolLM2 1.7B, quantized to q4 ONNX. Normal inference is offline and never downloads weights. Models run in a separate child process, with two CPU threads, bounded input/output and a deadline; deterministic tools do not load them.

```powershell
# Explicit online download/smoke benchmark; writes only inside this project
node dist/scripts/models.js
# Offline comparison
node dist/benchmarks/models.js
# Opt in for this terminal only, after reading benchmark results
$env:SENTINEL_MODEL='HuggingFaceTB/SmolLM2-1.7B-Instruct'
npm start
```

Model output must be strict JSON with known evidence IDs and no extra fields. It cannot set scope, execute commands, change decisions or promote hypotheses to facts. Invalid output, crashes, busy processes and deadlines fall back to deterministic behavior. **Models remain disabled by default because the measured specialist results do not justify promotion.** The default Antigravity config intentionally omits `SENTINEL_MODEL`.

## Backups and recovery

```powershell
node dist/scripts/maintenance.js backup data/sentinel.sqlite outputs/backup-2026-09-27.sqlite
node dist/scripts/maintenance.js restore outputs/backup-2026-09-27.sqlite data/restored.sqlite
```

Snapshots use SQLite's online backup API, include committed WAL data, verify integrity/audit/evidence, and refuse overwrites. Stop the server before switching `SENTINEL_DB` to the restored database. Both paths must remain within this project. Do not copy only the main SQLite file while the server is running.

Schema version 1 is created transactionally with `PRAGMA user_version`. Future migrations must back up first, run inside a transaction, and have restart/rollback tests. A newer unknown schema version is rejected. Audit chains detect accidental/tampered records, but are not externally signed and cannot prevent a local administrator from rewriting the whole database.

## Controlled improvement

```powershell
node dist/scripts/maintenance.js export-feedback data/sentinel.sqlite PROJECT_ID
```

This exports reviewed-correction candidates and their exact decision versions to `outputs/training-candidates.jsonl`. It does not train or modify weights. See `docs/MODEL-GOVERNANCE.md` for offline review, held-out evaluation and champion/challenger requirements. LoRA training is optional and intentionally not implemented without a suitable validated dataset.

## Layout

- `src/mcp`: protocol tools, resources, prompts and stdio lifecycle
- `src/storage`: migrations, graph/evidence/task persistence, audit and snapshots
- `src/memory`: bounded context compilation, FTS/graph retrieval and cache invalidation
- `src/security`: data-driven skills, scope/network controls, triage, severity, reports and lab
- `src/model`: optional process-isolated offline specialist and strict validation
- `tests`: subprocess, storage, security, recovery, reporting, model and live-lab acceptance tests
- `benchmarks`: transparent synthetic cases, performance and model comparisons
- `outputs`: measured results, example reports, PoC and status
- `docs`: plan, interfaces, limits, iteration evidence and operating schemas

Licenses for runtime dependencies and downloaded checkpoints remain with their upstream owners. Do not redistribute checkpoint weights without reviewing the applicable model card/license.

