import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { confined, directory, ROOT } from "../src/core.js";
const config = {
  mcpServers: {
    "sentinel-memory": {
      command: process.execPath,
      args: [confined("dist/src/mcp/server.js")],
      cwd: ROOT,
      env: { SENTINEL_DB: confined("data/sentinel.sqlite") },
    },
  },
};
for (const dir of [".agents", "antigravity"]) {
  directory(dir);
  const path = confined(dir + "/mcp_config.json");
  const existing = existsSync(path)
    ? JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""))
    : {};
  writeFileSync(
    path,
    JSON.stringify(
      {
        ...existing,
        mcpServers: { ...existing.mcpServers, ...config.mcpServers },
      },
      null,
      2,
    ),
  );
}
directory("examples");
const quote = (s: string) => JSON.stringify(s);
writeFileSync(
  confined("examples/codex.local.toml"),
  `# Generated for this checkout. Merge into your Codex MCP configuration.\n[mcp_servers.sentinel_memory]\ncommand = ${quote(process.execPath)}\nargs = [${quote(confined("dist/src/mcp/server.js"))}]\ncwd = ${quote(ROOT)}\nstartup_timeout_sec = 15\ntool_timeout_sec = 120\ndefault_tools_approval_mode = "prompt"\n\n[mcp_servers.sentinel_memory.env]\nSENTINEL_DB = ${quote(confined("data/sentinel.sqlite"))}\n`,
);
console.log("Workspace MCP configuration written inside " + ROOT);
