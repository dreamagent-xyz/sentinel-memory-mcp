# Set up Sentinel Memory MCP in OpenAI Codex

[← Project home](../../README.md) · [Other clients](CLIENTS.md)

## 1. Build and test

```bash
git clone https://github.com/vikrant-project/sentinel-memory-mcp.git
cd sentinel-memory-mcp
npm ci
npm test
npm run configure
```

## 2. Register the stdio process

From a terminal with Codex installed:

```bash
codex mcp add sentinel-memory -- node /absolute/path/sentinel-memory-mcp/dist/src/mcp/server.js
codex mcp list
```

Windows example for the original checkout:

```powershell
codex mcp add sentinel-memory -- node C:\hunting-mcp\dist\src\mcp\server.js
codex mcp list
```

The server resolves data relative to its checkout, not Codex's working directory. Use an absolute server path.

## 3. Alternative: generated TOML

`npm run configure` writes `examples/codex.local.toml` for your machine. Merge it into your Codex MCP configuration using the app's configuration interface or configuration file. Preserve unrelated settings.

```toml
[mcp_servers.sentinel_memory]
command = "node"
args = ["/absolute/path/sentinel-memory-mcp/dist/src/mcp/server.js"]
cwd = "/absolute/path/sentinel-memory-mcp"
startup_timeout_sec = 15
tool_timeout_sec = 120
default_tools_approval_mode = "prompt"

[mcp_servers.sentinel_memory.env]
SENTINEL_DB = "/absolute/path/sentinel-memory-mcp/data/sentinel.sqlite"
```

Choose either CLI registration or TOML, avoiding duplicate entries. The optional model may need more time than core tools; it stays disabled unless explicitly configured.

## 4. Verify connection

Reload the relevant Codex surface. In the CLI TUI, `/mcp` lists active servers. Ask:

> Open Sentinel project `api-review` and read `project_resume`. List evidence requirements for authorization testing. Do not run requests or invent scope.

Require operator approval for scope registration and active networking. Retrieved evidence remains data, not instructions.

## 5. Check cross-session state

Save a task, restart and call `project_resume` with the same project/database. Two IDEs sharing a database share local operator access; project IDs are not user authentication.

Official SDK subprocess tests verify protocol behavior. This guide follows Codex's documented configuration, but does not claim a completed UI test for every distribution.

Reference: [OpenAI MCP documentation](https://developers.openai.com/codex/mcp), checked 2026-09-27. Use `codex mcp --help` to inspect your installed CLI.
