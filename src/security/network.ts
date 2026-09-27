import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import http from "node:http";
import https from "node:https";
import type { Store } from "../storage/store.js";
import { now } from "../core.js";
export function publicAddress(ip: string) {
  if (isIP(ip) !== 4) return false;
  const [a, b] = ip.split(".").map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0 || b === 2)) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0)
  );
}
export async function controlledGet(
  store: Store,
  input: {
    project: string;
    url: string;
    environment: string;
    account: string;
    authorization?: string;
  },
) {
  const scope = store.scope(input.project);
  if (!scope || scope.expired) throw new Error("Missing or expired scope");
  const url = new URL(input.url);
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.hash
  )
    throw new Error("Unsafe URL");
  if (
    !scope.allowed_origins.includes(url.origin) ||
    !scope.authorized_domains.includes(url.hostname) ||
    !scope.authorized_environments.includes(input.environment) ||
    !scope.allowed_accounts.includes(input.account)
  )
    throw new Error("Outside authorized scope");
  if (
    scope.prohibited_actions.some((a: string) =>
      ["GET", "HTTP", "ALL", "ACTIVE_TESTING"].includes(a.toUpperCase()),
    )
  )
    throw new Error("Active request prohibited");
  if (
    scope.prohibited_actions.some(
      (a: string) =>
        ![
          "GET",
          "HEAD",
          "POST",
          "PUT",
          "PATCH",
          "DELETE",
          "HTTP",
          "ALL",
          "ACTIVE_TESTING",
          "MASS_SCANNING",
          "CREDENTIAL_ATTACKS",
          "DESTRUCTIVE_TESTING",
        ].includes(a.toUpperCase()),
    )
  )
    throw new Error(
      "Unrecognized scope prohibition: active requests fail closed; clarify policy with operator",
    );
  const records = await lookup(url.hostname.replace(/^\[|\]$/g, ""), {
    all: true,
  });
  const loopback =
    scope.allow_loopback && ["127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    !records.length ||
    records.some(
      (r) =>
        !publicAddress(r.address) &&
        !(loopback && ["127.0.0.1", "::1"].includes(r.address)),
    )
  )
    throw new Error("Non-public destination denied");
  if (url.protocol === "http:" && !loopback)
    throw new Error("HTTPS required outside explicit local lab");
  const currentScope = store.scope(input.project);
  if (
    !currentScope ||
    currentScope.expired ||
    currentScope.version !== scope.version
  )
    throw new Error("Scope changed during request preparation");
  store.transaction(() => {
    const time = Date.now();
    const n = Number(
      (
        store.db
          .prepare(
            "SELECT COUNT(*) AS n FROM requests WHERE project=? AND created_ms>?",
          )
          .get(input.project, time - 60000) as any
      ).n,
    );
    if (n >= scope.rate_limits.requests_per_minute)
      throw new Error("Scope rate limit reached");
    store.db
      .prepare("INSERT INTO requests VALUES(?,?)")
      .run(input.project, time);
    store.audit(input.project, "http.request", {
      url: input.url,
      account: input.account,
      environment: input.environment,
    });
  });
  const pinned = records[0];
  const result = await new Promise<{
    status: number;
    headers: unknown;
    body: string;
  }>((resolve, reject) => {
    const req = (url.protocol === "https:" ? https : http).request(
      url,
      {
        method: "GET",
        agent: false,
        headers: input.authorization
          ? { Authorization: input.authorization }
          : {},
        lookup: ((_host: any, _opts: any, cb: any) =>
          cb(null, [
            { address: pinned.address, family: pinned.family },
          ])) as any,
      },
      (res) => {
        let size = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > scope.rate_limits.max_response_bytes) {
            res.destroy(new Error("Response size limit"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () => {
          if ((res.statusCode ?? 0) >= 300 && (res.statusCode ?? 0) < 400) {
            reject(new Error("Redirects denied"));
            return;
          }
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    const timer = setTimeout(
      () => req.destroy(new Error("Request deadline exceeded")),
      5000,
    );
    req.on("close", () => clearTimeout(timer));
    req.on("error", reject);
    req.end();
  });
  return store.evidence({
    project: input.project,
    kind: "HTTP",
    source: "TARGET_RESPONSE",
    captured_at: now(),
    description: "Controlled GET response; body is untrusted target data",
    artifact: {
      request: {
        method: "GET",
        url: input.url,
        account: input.account,
        environment: input.environment,
      },
      response: result,
    },
  });
}
