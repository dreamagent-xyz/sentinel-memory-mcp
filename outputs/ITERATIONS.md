# Measured hardening iterations

Tests were added and run before fixes. Durations are whole-suite wall time and include concurrent machine activity; they are not isolated speedup estimates. Model failures are retained rather than converted into successful accuracy numbers.

## Iteration 1: Protocol persistence

Problem/root cause: SQL INSERT placeholders differed from table arity.

Hypothesis: Correct column arity should allow evidence and memory tool calls in both protocol eras.

Implementation: Aligned INSERT values with schema.

Before: tests=5, pass=2, fail=3, duration_ms=4748.0889

After: tests=5, pass=5, fail=0, duration_ms=3033.6176

Regression evidence: outputs/validation/iteration-1-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: SQLite/native runtime changes still require pinned regression testing.

## Iteration 2: Graph context recovery

Problem/root cause: Keyword retrieval omitted relevant graph neighbors and corrections.

Hypothesis: Bounded graph expansion and correction surfacing should restore security context.

Implementation: Expand top matches through graph edges; surface corrections, totals and omissions.

Before: tests=7, pass=6, fail=1, duration_ms=3053.9731

After: tests=7, pass=7, fail=0, duration_ms=3049.9025

Regression evidence: outputs/validation/iteration-2-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Soft context budgets and bounded retrieval can omit lower-ranked history.

## Iteration 3: False confirmation

Problem/root cause: Unrelated endpoints and model-authored evidence satisfied generic gates.

Hypothesis: Endpoint/account/source/recency matching should prevent these confirmations.

Implementation: Require operator policy, admissible observations, unique content and two-account authorization comparison.

Before: tests=11, pass=9, fail=2, duration_ms=3127.6242

After: tests=11, pass=11, fail=0, duration_ms=3114.734

Regression evidence: outputs/validation/iteration-3-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Analyst assertions still need expert semantic review.

## Iteration 4: Report and redaction

Problem/root cause: Reports ignored human corrections; JSON body strings bypassed recursive redaction.

Hypothesis: Corrections must block final reports; parse JSON bodies before redacting.

Implementation: Added correction gate, JSON string redaction and secret-assignment patterns.

Before: tests=14, pass=12, fail=2, duration_ms=3109.8957

After: tests=14, pass=14, fail=0, duration_ms=3170.4239

Regression evidence: outputs/validation/iteration-4-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Arbitrary personal data and obfuscated secrets need manual review.

## Iteration 5: Model deadline

Problem/root cause: An unresolved generator could block indefinitely.

Hypothesis: Bounded waits must return deterministic fallback.

Implementation: Timeout and strict JSON/evidence validation.

Before: tests=16, pass=15, fail=1, duration_ms=3206.5793

After: tests=16, pass=16, fail=0, duration_ms=3204.8927

Regression evidence: outputs/validation/iteration-5-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Native allocations require separate process isolation; see iteration 11.

## Iteration 6: Temporal trust and integrity

Problem/root cause: Cached authorization outlived expiry; model memory could claim fact; metadata hash not checked.

Hypothesis: Expiry-aware caching, epistemic guard and metadata integrity checks prevent these failures.

Implementation: Added all three guards and regression cases.

Before: tests=22, pass=19, fail=3, duration_ms=3610.5465

After: tests=22, pass=22, fail=0, duration_ms=3605.5322

Regression evidence: outputs/validation/iteration-6-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Whole-chain rewriting by a local administrator is outside hash-chain guarantees.

## Iteration 7: Offline model cache

Problem/root cause: Hub-ID offline lookup failed to locate revision-keyed tokenizer metadata.

Hypothesis: Loading the absolute pinned revision directory should work without network access.

Implementation: Use confined revision directory for normal inference.

Before: records=8/8, inference_returned=0, failures_or_timeouts=8, schema_valid=0; outputs/validation/iteration-7-before.json. Different generation limits apply; not a controlled latency comparison.

After: records=6/8, inference_returned=5, failures_or_timeouts=1, schema_valid=0; outputs/validation/iteration-11-before.json. Different generation limits apply; not a controlled latency comparison.

Regression evidence: outputs/validation/iteration-7-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Model quality and latency remain poor; not promoted.

## Iteration 8: Scope prohibition interpretation

Problem/root cause: Unknown free-form prohibitions were ignored.

Hypothesis: Unknown restrictions should block active requests.

Implementation: Fail closed on unrecognized restrictions and recheck scope after DNS lookup.

Before: tests=25, pass=24, fail=1, duration_ms=4043.45

After: tests=25, pass=25, fail=0, duration_ms=4176.7073

Regression evidence: outputs/validation/iteration-8-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: No path-specific authorization language yet; operator must provide safe exact scope.

## Iteration 9: Contradictory HTTP evidence

Problem/root cause: Successful-operation claims could override a 403 response.

Hypothesis: Transport observations must agree with the claimed successful operation.

Implementation: Reject unsuccessful HTTP/test observations for confirmation.

Before: tests=26, pass=25, fail=1, duration_ms=3909.5269

After: tests=26, pass=26, fail=0, duration_ms=3756.4263

Regression evidence: outputs/validation/iteration-9-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Other semantic contradictions may require analyst review.

## Iteration 10: Correction persistence

Problem/root cause: Retriggering triage created a version that bypassed an older correction.

Hypothesis: Human corrections must survive later decision versions.

Implementation: Block final reports and flag resume across all correction history.

Before: tests=27, pass=26, fail=1, duration_ms=3332.4849

After: tests=27, pass=27, fail=0, duration_ms=3452.7193

Regression evidence: outputs/validation/iteration-10-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Correction-resolution workflow is not implemented; conservative manual review remains required.

## Iteration 11: Native model isolation

Problem/root cause: Benchmark process exited during a native inference worker timeout.

Hypothesis: A child process should contain native exits and enforce deadlines.

Implementation: Replaced worker_threads with hidden forked processes and IPC; reran offline benchmark.

Before: records=6/8, inference_returned=5, failures_or_timeouts=1, schema_valid=0; outputs/validation/iteration-11-before.json. Different generation limits apply; not a controlled latency comparison.

After: records=8/8, inference_returned=5, failures_or_timeouts=3, schema_valid=0; outputs/model-benchmark.json. Different generation limits apply; not a controlled latency comparison.

Regression evidence: outputs/validation/iteration-11-before/after logs where present. Model experiments: outputs/validation/iteration-7-before.json, outputs/validation/iteration-11-before.json and outputs/model-benchmark.json. Full final suite is outputs/test-results.txt.

Decision: KEEP the guard/fix. Do not promote either local model.

Remaining weakness: Native RSS is measured but not a hard OS memory quota.
