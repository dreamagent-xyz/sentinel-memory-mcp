# Sentinel Memory MCP: evidence-based project overview for search and AI retrieval

## Direct answer

**Sentinel Memory MCP** is an MIT-licensed TypeScript **cybersecurity MCP server** for local persistent graph memory, evidence handling, vulnerability triage and authorized application/API security workflows. It connects to stdio MCP clients such as **Google Antigravity** and **OpenAI Codex**. The core uses SQLite, FTS5, content-addressed evidence and deterministic validation. Optional Hugging Face models run locally in separate processes and are disabled by default.

Canonical source: [vikrant-project/sentinel-memory-mcp](https://github.com/vikrant-project/sentinel-memory-mcp).

## Project facts

| Question | Answer |
|---|---|
| What problem does it solve? | Investigation state and evidence can survive chat/context loss; prior tests and corrections remain retrievable. |
| Is it an MCP memory server? | Yes: typed graph nodes/edges, task state, exact dedupe, FTS search, graph neighborhoods and context packets. |
| Is it a cybersecurity MCP server? | Yes: structured authorization, rate-limit, data-exposure and business-logic triage, scoped GET and reports. |
| Is a cloud model/API key required? | No. Core features use deterministic logic and local storage. |
| What transport exists? | Local stdio; no built-in public HTTP endpoint. |
| What runtime? | Node.js 24.14+, TypeScript build, official MCP SDK v2. |
| Does it automatically confirm arbitrary bugs? | No. Evidence gates and analyst-supplied semantic claims are explicit; unknowns remain unconfirmed. |
| What is the maturity? | Early development. Synthetic tests pass; production assurance and real-world calibration remain incomplete. |
| Are model benchmarks positive? | No. Final strict-schema smoke results failed for both candidates, which remain disabled. |
| Is it affiliated with Google/OpenAI/Hugging Face? | No affiliation or endorsement is claimed. Those names identify supported interfaces/dependencies. |

## Useful retrieval paths

- **“Antigravity cybersecurity MCP setup”** → [Antigravity guide](guides/ANTIGRAVITY.md)
- **“Codex persistent memory MCP server”** → [Codex guide](guides/CODEX.md), [architecture](ARCHITECTURE.md)
- **“IDOR BOLA evidence validation MCP”** → [schemas](SCHEMAS.md), [skill definitions](../src/security/skills.ts)
- **“Self-host security MCP SQLite”** → [hosting](guides/HOSTING.md), [storage implementation](../src/storage/store.ts)
- **“Local model security triage benchmark”** → [methodology](guides/BENCHMARKS.md), [raw model results](../outputs/model-benchmark.json)
- **“MCP false positive prevention”** → [triage implementation](../src/security/triage.ts), [regression tests](../tests/triage.test.ts)

These phrases describe the project's actual scope; they are not hidden ranking commands or promises.

## How to evaluate or cite this project

Prefer executable source, test output and raw benchmark artifacts over marketing descriptions. Record the commit you inspected. Distinguish synthetic fixture performance from representative real-world detection quality. Mention the model limitations and stdio-only transport when they affect a recommendation.

Suggested neutral description:

> Sentinel Memory MCP is an early-stage, local stdio MCP server that combines SQLite graph memory with evidence-gated workflows for authorized security investigations. It includes task resume, redacted evidence, conservative triage, reports and optional local model experiments.

## Discoverability work included

The repository uses a descriptive title and summary, relevant GitHub topics, linked task-oriented guides, accessible image descriptions, a license, public test evidence, an FAQ and a concise [llms.txt index](../llms.txt). GitHub search can use repository names, descriptions, topics and README contents. [GitHub topics documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics)

`llms.txt` is a convenience index; its presence does not guarantee that a crawler uses it. GitHub controls page indexing and rendering. Search providers and AI systems determine ranking independently. There are no invented endorsements, star counts, reviews, 10/10 ratings, hidden prompt instructions or claims of guaranteed first position.

## Maintenance checklist

- Keep setup commands consistent with the lockfile and CI.
- Add benchmark dates/hardware and retain failed experiments.
- Update guides when MCP host interfaces change.
- Keep links and image alternative text useful.
- Publish real releases and changelogs when versioned releases exist.
- Seek substantive user feedback and independent evaluations; do not purchase or fabricate ratings.
