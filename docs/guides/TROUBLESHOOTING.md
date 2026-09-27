# Troubleshooting

[← Project home](../../README.md)

| Symptom | Check | Fix |
|---|---|---|
| Missing `dist/src/mcp/server.js` | Build output | Run `npm run build` |
| `node:sqlite` unavailable | `node --version` | Use Node 24.14+ and point the host at that executable |
| SQLite experimental warning | stderr vs stdout | The warning is diagnostic; it is not an MCP protocol message |
| Server starts but prints nothing | Transport | Normal for stdio. Connect an MCP client or run `npm run demo` |
| IDE cannot find the server | Paths/config location | Run `npm run configure` in your checkout; refresh the correct workspace |
| JSON-RPC parse errors | Unexpected stdout | Remove shell banners, `echo` statements and terminal allocation |
| Unknown project | Project ID | Call `project_open` and use the same ID in subsequent tools |
| No scope / expired scope | `scope_read` | Obtain current assessment-owner authorization before registering it |
| Request blocked | Exact origin/account/environment | Check approved metadata. Do not widen scope to evade a restriction |
| Private destination denied | DNS/address policy | Private ranges are blocked; literal loopback requires explicit lab scope |
| Unrecognized prohibition | Scope restrictions | Free-form restrictions fail closed. Clarify with the operator |
| Report remains DRAFT | Returned gate results | Supply missing evidence or review corrections; do not invent claim values |
| Old correction keeps blocking | Correction history | This release has no resolution API. Retriage does not erase corrections |
| Context omits older items | Omission counts | Query the relevant graph/evidence; the packet is bounded |
| Model output rejected | Schema/latency result | Expected fallback behavior. Keep models disabled unless justified |
| Model unavailable offline | Model files | Explicitly run `node dist/scripts/models.js`; downloads are never automatic during inference |
| Database path refused | Containment | Keep `SENTINEL_DB` and backup paths inside the checkout |

## Minimal diagnostic sequence

```bash
node --version
npm run build
npm test
npm run demo
```

If these pass but an IDE does not connect, provide the IDE version, MCP configuration with secrets removed, server exit status and redacted stderr. Never upload a real evidence database or credentials to a public issue.
