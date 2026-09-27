import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { confined, ROOT } from "../src/core.js";
for (const mode of ["legacy", "auto"] as const)
  test(
    "MCP " + mode + " real stdio discovery, validation, persistence",
    async () => {
      const db = confined("work/mcp-" + randomUUID() + ".sqlite");
      const connect = async () => {
        const client = new Client(
          { name: "sentinel-test", version: "1.0.0" },
          { versionNegotiation: { mode } },
        );
        const transport = new StdioClientTransport({
          command: process.execPath,
          args: [confined("dist/src/mcp/server.js")],
          cwd: ROOT,
          env: { ...(process.env as Record<string, string>), SENTINEL_DB: db },
          stderr: "pipe",
        });
        await client.connect(transport);
        return client;
      };
      let client = await connect();
      try {
        const tools = await client.listTools();
        assert.ok(tools.tools.length >= 18);
        assert.ok(tools.tools.find((t) => t.name === "project_resume"));
        assert.equal((await client.listResources()).resources.length, 1);
        assert.equal(
          (await client.listResourceTemplates()).resourceTemplates.length,
          4,
        );
        assert.equal((await client.listPrompts()).prompts.length, 6);
        let r = await client.callTool({
          name: "project_open",
          arguments: { project: "p", name: "MCP project" },
        });
        assert.ok(!r.isError);
        r = await client.callTool({
          name: "evidence_store",
          arguments: {
            project: "p",
            kind: "HTTP",
            source: "TARGET_RESPONSE",
            captured_at: new Date().toISOString(),
            description: "test",
            artifact: { status: 200 },
          },
        });
        assert.ok(!r.isError, JSON.stringify(r));
        r = await client.callTool({
          name: "memory_store",
          arguments: {
            project: "p",
            entity: "end",
            type: "ENDPOINT",
            state: "OBSERVATION",
            summary: "object endpoint",
            provenance: { source: "USER_INSTRUCTION", reference: "test" },
          },
        });
        assert.ok(!r.isError, JSON.stringify(r));
        r = await client.callTool({
          name: "project_open",
          arguments: { project: "../escape", name: "invalid" },
        });
        assert.equal(r.isError, true);
        await client.close();
        client = await connect();
        const resource = await client.readResource({
          uri: "sentinel://project/p/context",
        });
        assert.match(JSON.stringify(resource), /object endpoint/);
        assert.equal(
          client.getProtocolEra(),
          mode === "auto" ? "modern" : "legacy",
        );
      } finally {
        await client.close();
      }
    },
  );
