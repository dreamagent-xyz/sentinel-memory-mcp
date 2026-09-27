# Set up Sentinel Memory MCP in Google Antigravity

[← Project home](../../README.md) · [Troubleshooting](TROUBLESHOOTING.md)

## 1. Install the local server

```bash
git clone https://github.com/vikrant-project/sentinel-memory-mcp.git
cd sentinel-memory-mcp
npm ci
npm test
npm run configure
```

Use Node 24.14+. `configure` creates `.agents/mcp_config.json` using your Node executable and checkout paths. It preserves other existing server entries and writes an inspection copy under `antigravity/`.

## 2. Open the checkout in Antigravity

Open the repository folder as your workspace. In the agent side panel, open the menu → **MCP Servers** → **Manage MCP Servers**. Refresh the list. Depending on the installed surface, this may be under Settings → Customizations.

The generated configuration follows this shape:

```json
{
  "mcpServers": {
    "sentinel-memory": {
      "command": "node",
      "args": ["/absolute/path/sentinel-memory-mcp/dist/src/mcp/server.js"],
      "cwd": "/absolute/path/sentinel-memory-mcp",
      "env": {"SENTINEL_DB": "/absolute/path/sentinel-memory-mcp/data/sentinel.sqlite"}
    }
  }
}
```

For `C:\hunting-mcp`, generated paths point there. Do not paste another developer's paths into your configuration.

## 3. Verify discovery

Look for `project_open`, `project_resume`, `security_skills` and `scope_read`. Ask:

> Use Sentinel to open project `api-review` named `Authorized API review`. Read its resume state and list security skills. Do not send network requests.

A new project has no scope and no completed tasks. Record genuine assessment-owner authorization before any active request. Keep approval enabled for `scope_register` and `security_controlled_get`.

## 4. Use the workflow skill

[`.agents/skills/sentinel-memory/SKILL.md`](../../.agents/skills/sentinel-memory/SKILL.md) explains preserving state, duplicate checks, evidence and untrusted responses. Host skill discovery is separate from MCP discovery.

## 5. Verify persistence

Create a harmless task with `task_update`, including a next action. Restart the IDE, reconnect Sentinel, then call `project_resume` with the same project ID. The task should persist in SQLite.

The automated suite verifies a 50-task restart with MCP/storage clients. IDE-specific restart remains a separate acceptance check.

## Optional: use another workspace

Use the raw MCP configuration editor to add the server with absolute paths. Google's documented locations are global `~/.gemini/config/mcp_config.json` and workspace `.agents/mcp_config.json`. The setup script only modifies this checkout, never global settings.

Reference: [Google MCP documentation](https://antigravity.google/docs/mcp), checked 2026-09-27. UI labels vary by installed surface.
