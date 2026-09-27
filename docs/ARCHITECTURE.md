# Architecture and trust boundaries

[← Project home](../README.md)

![Architecture](assets/architecture.png)

## Request path

The official SDK serves both protocol eras over stdio. Zod validates arguments; shared bounds reject oversized objects. Every project operation requires an explicit project ID. The server derives its filesystem root from its installed code, then confines database and output paths to that checkout.

## Persistent memory

SQLite runs in WAL mode with foreign keys, busy timeout and full synchronous writes. Typed nodes keep entity identity and version history. Edges reference existing project-local nodes. Canonical JSON is redacted and SHA-256 addressed in a separate blob table. Repeated content can share a blob without replacing meaningful context with a hash.

FTS5 searches current summaries. Context compilation expands relevant graph neighbors, preserves epistemic state/provenance, includes scope/tasks/corrections and flags omissions. Exact context caches depend on project audit revision and scope expiry. Layers L0–L5 are explicit labels, not a claim of automatic memory promotion.

## Evidence and decisions

Evidence IDs cover project, kind, source, description, capture time and redacted blob identity. Reads verify both metadata and content hashes. Triage checks supplied claim references, policy-source eligibility, exact endpoint/account matches, freshness, successful observations and skill-specific requirements. Numeric probability is withheld; coverage means completeness, not calibrated confidence.

Decisions are versioned. Human corrections append history and block final reports across later retriage. A saved report is a snapshot; regeneration re-evaluates scope and gates. Corrections do not have an automatic resolution mechanism in this version.

## Network boundary

One controlled GET checks scope and expiry, exact origins/domains, accounts/environments and recognized prohibitions. DNS addresses are resolved and pinned, private ranges denied except explicit literal lab loopback, redirects refused, response size and time bounded, and request counts persisted. HTTPS is required outside that local lab exception.

The tool does not guarantee that a badly designed GET is side-effect free. The operator must select permitted, minimally impactful actions. Scope records are attestations, not independent proof of authorization.

## Local model boundary

Pinned q4 checkpoints load only when explicitly requested. Normal inference reads the pinned local revision directory with remote access disabled. A separate child process contains native failures; IPC returns bounded output. Strict JSON schema and evidence-ID validation precede any accepted advisory result. The model has no tool executor and no authority to change scope, decisions or weights.

## Threat model

| Untrusted input | Protection | Residual limit |
|---|---|---|
| Target responses/repository text | Source labels, no command execution, advisory-only model | Host agent must continue treating data as data |
| Imported claim evidence | Reference, source, date and context checks | Analyst could supply false semantic assertions |
| SQL/FTS input | Parameterized SQL, quoted bounded FTS terms | SQLite/runtime defects remain dependency risk |
| Filesystem paths | Checkout containment and real-path checks | Local administrator remains trusted |
| Model output | Strict schema, known evidence IDs, deadline, child process | Native memory has no hard OS quota |
| Local database modification | Blob and metadata hashes, audit chain | An administrator can rewrite an unsigned chain |

See [limitations](LIMITATIONS.md) for the complete boundary and [reviews](REVIEWS.md) for checks performed.
