# Security policy

Sentinel Memory MCP is an early-stage, local, single-operator research tool. It is intended for authorized application/API security work. It does not grant authorization to assess a third party.

## Report a vulnerability privately

Use the repository's **Security → Report a vulnerability** option if it is enabled. If unavailable, open an issue containing only a request for a private contact channel; do not include exploit details, credentials, private evidence or target identifiers in a public issue.

Describe the affected commit, expected/actual behavior, minimal synthetic reproduction, impact and a proposed mitigation if known. Please use the local lab for reproductions. No response-time SLA or bug bounty is offered.

## Supported version

The current `main` branch is the development line. There is no long-term-support release yet. Apply reviewed fixes and rerun the suite before relying on a deployment.

## Boundaries

- Local stdio access is trusted operator access; project IDs are not authentication.
- Keep evidence databases, secrets, real target details and downloaded model weights out of public commits.
- Confirm scope with the assessment owner before registering authorization or sending requests.
- Scope registration is an operator attestation; imported evidence can be wrong.
- Local models cannot execute tools, authorize targets or confirm vulnerabilities.
- Redaction is pattern-based and is not a comprehensive data-loss-prevention system.
- No remote HTTP service, OAuth server or multi-user tenancy is included.

See [the full limitations](docs/LIMITATIONS.md) and [self-hosting guide](docs/guides/HOSTING.md).
