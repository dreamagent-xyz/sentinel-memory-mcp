# Controlled model improvement

Keep deterministic rules, retrieved examples and model suggestions separate. A retrieved similar case is a prior, never proof that a new finding is real. Corrections are appended against an exact decision version and remain visible. Source material remains untrusted data across every channel.

The current champion is deterministic triage. Model benchmark outputs are retained even when malformed or wrong; invalid JSON is not repaired silently. No numeric confidence probability is produced from these few synthetic cases. Qwen3 0.6B and SmolLM2 1.7B were chosen as two permissively licensed, CPU-quantizable size points with available ONNX weights, not claimed as universally best models. Gemma/gated alternatives were not downloaded; embeddings were deferred because the structured FTS/graph baseline already met the local retrieval target.

Before optional LoRA or adapter work:

1. Export feedback candidates, preserving original decisions, corrections, reviewer identity and evidence references.
2. Have an authorized analyst adjudicate examples. Remove secrets and personal data; confirm rights to use the data.
3. Split by project/target and time to avoid leakage. Keep a held-out set with both true vulnerabilities and lookalike false positives.
4. Train offline with pinned base/adaptor checksums. Do not mutate a running server's weights.
5. Evaluate rules-only, retrieval-only, model-only and hybrid behavior. Measure confirmed precision/recall, false-positive rate, schema validity, latency, CPU, peak native RAM and adversarial robustness.
6. Require non-inferior confirmed precision, a meaningful measured benefit, no critical regression and a human-signed promotion record. Benchmark sample size and uncertainty must be disclosed.
7. Keep the previous manifest/checkpoint and rollback instructions. Promotion changes the configured model only after approval; it never grants the model authority over scope or findings.

No training code or automatic champion promotion is supplied in this build. There is no suitable adjudicated domain dataset, and the synthetic smoke benchmark cannot support such a decision.
