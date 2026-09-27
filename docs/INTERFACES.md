# Verified upstream interfaces

Checked 2026-09-27 against official documentation, npm registry and installed type declarations.

- MCP stable specification: https://modelcontextprotocol.io/specification/2026-07-28
- SDK v2 documentation: https://ts.sdk.modelcontextprotocol.io/v2/
- Protocol eras and negotiation: https://ts.sdk.modelcontextprotocol.io/v2/protocol-versions
- Antigravity custom MCP configuration: https://antigravity.google/docs/mcp
- FIRST CVSS 3.1 base equations: https://www.first.org/cvss/v3-1/specification-document
- Transformers.js pipeline: https://huggingface.co/docs/transformers.js/pipelines
- Qwen checkpoint: https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX
- Original Qwen model/license: https://huggingface.co/Qwen/Qwen3-0.6B
- SmolLM checkpoint/license: https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct

Registry resolved `@modelcontextprotocol/server` and `client` to 2.1.0. The installed `serveStdio` factory handles modern discovery and legacy initialization. Tests assert the negotiated era, resource/tool/prompt discovery, validation errors and restart persistence. Antigravity configuration uses `mcpServers`, `command`, `args`, `cwd` and `env` in workspace `.agents/mcp_config.json`; global configuration was not modified.

Transformers.js's automatic component discovery initially failed when asked to load an offline Hub ID with a revision-keyed cache. Selecting the existing absolute revision directory solved this without enabling runtime networking. `models/manifest.json` pins revisions. Model cards and measured resource usage must be reviewed before distribution or promotion.
