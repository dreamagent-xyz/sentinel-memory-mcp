# Self-host Sentinel: workstation, Docker, or private VPS

[← Project home](../../README.md) · [Security policy](../../SECURITY.md)

Sentinel is a **stdio MCP server**. The MCP client launches a process and exchanges messages over stdin/stdout. You do not need a web host, public port or API key for local operation.

| Deployment | Transport | Status |
|---|---|---|
| Local Node process | stdio | Tested on the original Windows/Node 24 environment |
| Docker launched by the MCP client | Docker stdin/stdout | Recipe supplied; original machine had no Docker runtime |
| Private VPS reached through SSH | SSH stdin/stdout | Recipe supplied; no remote VPS deployment performed |
| Public HTTP MCP service | Not implemented | Requires an authenticated gateway and separate security design |

## Option A — local process

```bash
npm ci
npm run build
node dist/src/mcp/server.js
```

Without an MCP client this waits for messages; silence is normal. Let your IDE start/stop it. Do not run it under a daemon that discards stdin and expect a connected MCP session.

Persistence defaults to `data/sentinel.sqlite`, resolved relative to the checkout. A custom `SENTINEL_DB` must remain inside that directory tree. Local filesystem permissions determine access.

## Option B — Docker stdio

The supplied Dockerfile builds from the lockfile and runs as the unprivileged `node` user. It exposes no TCP ports.

```bash
docker build -t sentinel-memory-mcp:local .
docker volume create sentinel-memory-data
docker run --rm -i --mount source=sentinel-memory-data,target=/app/data sentinel-memory-mcp:local
```

Use **`-i` and no `-t`**: a pseudo-terminal can corrupt protocol framing. Configure your host to launch Docker:

```json
{
  "mcpServers": {
    "sentinel-memory": {
      "command": "docker",
      "args": ["run", "--rm", "-i", "--mount", "source=sentinel-memory-data,target=/app/data", "sentinel-memory-mcp:local"]
    }
  }
}
```

The named volume holds SQLite between container starts. Verify write permissions and backup/restore in your environment before storing important evidence. Do not mount your whole home directory. Model weights are not baked into the image; core features do not need them.

The loopback test lab runs inside its own process/network namespace. If a client/container arrangement separates it from the server, do not assume `127.0.0.1` refers to your host workstation. Prefer running `npm run demo` directly in the checked-out environment for the documented lab test.

## Option C — private VPS over SSH

On a VPS you control, install Node 24.14+, clone the repository into a dedicated operator-owned directory, run `npm ci`, `npm test` and `npm run build`. Use a restricted account and your normal SSH key management. Keep the database on local disk.

From your MCP client machine, use an SSH host alias that already connects non-interactively:

```json
{
  "mcpServers": {
    "sentinel-memory-vps": {
      "command": "ssh",
      "args": ["-T", "sentinel-vps", "node", "/srv/sentinel-memory-mcp/dist/src/mcp/server.js"]
    }
  }
}
```

This starts one server for the SSH session. Ensure remote shell startup prints nothing to stdout. Use paths without spaces for this recipe. SSH identity verification must be configured normally; do not disable host-key checking. The remote database defaults to `/srv/sentinel-memory-mcp/data/sentinel.sqlite`.

This recipe was not executed against a VPS in this project. SSH transport does not add multi-user authorization inside Sentinel; each permitted process user has the local application's operator privileges.

## Backups and restore

```bash
node dist/scripts/maintenance.js backup data/sentinel.sqlite outputs/backup.sqlite
node dist/scripts/maintenance.js restore outputs/backup.sqlite data/restored.sqlite
```

Both paths must stay in the checkout. Existing destination files are refused. The online backup API captures committed WAL data and verifies the snapshot. Stop clients before switching `SENTINEL_DB` to a restored database. Encrypt and copy backups off-machine through your own approved process; they may contain sensitive evidence.

## Updates

1. Save a verified backup.
2. Stop the MCP connection.
3. Fetch and review the desired commit.
4. Run `npm ci`, `npm test` and `npm run build`.
5. Restart the client and verify `project_resume`.

The current schema is v1. Unknown newer schemas are refused. There is no production historical migration record yet.

## What about public hosting?

GitHub hosts source and documentation, not this running stdio process. Vercel/Netlify/static hosting cannot directly serve it as an HTTP MCP endpoint. A future remote service would need a Streamable HTTP implementation, authentication, per-user authorization, quotas, TLS, secret management, audit policy and remote threat review. None of those should be implied by putting this process behind a proxy.
