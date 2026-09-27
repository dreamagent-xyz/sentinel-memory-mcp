# Contributing

Small, evidence-backed changes are welcome. Start with an issue describing the problem and a minimal synthetic reproduction. Use public example domains and lab accounts only.

```bash
npm ci
npm test
npm run docs:check
npm run demo
```

1. Add a regression that fails before the fix.
2. Preserve project isolation, scope checks, source labels and epistemic state.
3. Keep raw credentials and private target data out of fixtures and output files.
4. Make a general fix rather than matching a benchmark case ID.
5. Run the relevant tests; update the full suite when a shared boundary changes.
6. Record measured results and limitations. Do not claim representative accuracy from synthetic fixtures.
7. Update user documentation and the tool schema when behavior changes.

For model changes, preserve strict output validation and deterministic fallback. A new model must earn promotion with a held-out dataset, precision/recall, schema reliability, adversarial cases, latency and resource measurements. See [model governance](docs/MODEL-GOVERNANCE.md).

The source and project-authored documentation are MIT licensed. Dependency/model licenses are separate. Contributions should be compatible with that license.
