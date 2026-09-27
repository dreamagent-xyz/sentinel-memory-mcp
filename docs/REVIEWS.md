# Subsystem review record

Reviews below were performed as distinct checks by the implementing agent, not independent external reviewers. No review certification is claimed.

| Review perspective | Evidence inspected | Finding and disposition |
|---|---|---|
| Architecture | SQLite schema, transactions, process lifecycle, backup API | WAL/full synchronous, parameterized queries, project keys and version history implemented. Backup/restore tested. Single-operator boundary retained. |
| Security | Scope and DNS enforcement, redaction, metadata hashes, raw target content | Added exact-origin checks, no redirects, size/deadline/rate bounds, unknown-prohibition rejection, expiry recheck, JSON-body redaction and metadata integrity verification. Imported facts still require analyst review. |
| ML | Real CPU outputs from two pinned checkpoints; malformed/timeout cases | Rejected invalid/adversarial output. Fixed offline revision loading. Replaced threads with child processes after native shutdown failure. No model promotion or training claim. |
| MCP compatibility | Installed SDK types, official docs, real client subprocess tests | Modern and legacy discovery/calls/restart pass. Four resource templates and six prompts verified. Actual Antigravity UI check pending user. |
| Performance | 500-node graph, 100 search/graph/context samples, raw synthetic history | Local p95 targets met. FTS remains baseline; no unsupported claim that embeddings improve retrieval. Model latency is unsuitable for routine calls. |
| False positives | 32 synthetic cases plus endpoint/source/denied-response adversarial regressions | Conservative gates reject unrelated evidence and preserve missing facts. All synthetic expected labels pass; real-world calibration remains untested. |
| Reports | Generated Markdown, evidence IDs/hashes, lab reproduction, correction histories | Draft gates and persisted report snapshots work. Corrections survive retriage. Remediation semantics and broader impact need human review. |

The final test output and iteration report document actual executions. Future changes should add a failing regression before fixing a discovered weakness, then rerun appropriate full-suite checks and benchmarks.
