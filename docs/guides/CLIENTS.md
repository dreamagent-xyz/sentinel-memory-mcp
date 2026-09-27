# Connect another stdio MCP client

[← Project home](../../README.md)

Build with `npm ci` and `npm run build`. Configure:

```text
Executable: node
Arguments: /absolute/path/sentinel-memory-mcp/dist/src/mcp/server.js
Working directory: /absolute/path/sentinel-memory-mcp
Environment: SENTINEL_DB=/absolute/path/sentinel-memory-mcp/data/sentinel.sqlite
```

The database must stay inside the checkout. Clients using `mcpServers` JSON can adapt [this example](../../examples/mcp_config.example.json). Each host chooses its own configuration location; Codex TOML is not interchangeable with client JSON.

## Transport expectations

- MCP messages use stdin/stdout; diagnostics use stderr.
- Do not add shell banners or prompts to stdout.
- Keep stdin open for the connection. EOF closes it.
- Both modern discovery and legacy initialization are tested using official clients.
- This project has no HTTP, SSE, WebSocket or OAuth server endpoint.

Start with `project_open`, `scope_read` and `project_resume`. Run `npm run demo` to separate host configuration issues from server issues.
