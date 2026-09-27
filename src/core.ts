import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, resolve, relative, isAbsolute } from "node:path";
import { existsSync, realpathSync, mkdirSync } from "node:fs";

// dist/src/core.js -> repository root. Never depend on the host IDE's cwd.
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export function confined(path: string): string {
  const target = resolve(ROOT, path);
  const check = (p: string) => {
    const r = relative(realpathSync(ROOT), p);
    if (
      r === ".." ||
      r.startsWith(".." + (process.platform === "win32" ? "\\" : "/")) ||
      isAbsolute(r)
    )
      throw new Error("Path outside project root");
  };
  check(target);
  let ancestor = target;
  while (!existsSync(ancestor)) ancestor = dirname(ancestor);
  check(realpathSync(ancestor));
  return target;
}
export function directory(path: string) {
  const p = confined(path);
  mkdirSync(p, { recursive: true });
  return p;
}
export function canonical(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value))
    return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (typeof value === "object" && value)
    return (
      "{" +
      Object.keys(value)
        .sort()
        .map(
          (k) =>
            JSON.stringify(k) +
            ":" +
            canonical((value as Record<string, unknown>)[k]),
        )
        .join(",") +
      "}"
    );
  throw new Error("Only finite JSON values can be canonicalized");
}
export const hash = (v: unknown) =>
  createHash("sha256").update(canonical(v)).digest("hex");
export const now = () => new Date().toISOString();
export function bounded(value: unknown, bytes = 262144) {
  if (Buffer.byteLength(canonical(value)) > bytes)
    throw new Error("Input exceeds size limit");
}
const secretKey =
  /^(authorization|proxy.authorization|cookie|set.cookie|.*password.*|.*passwd.*|.*secret.*|.*token.*|.*api.?key.*|session.?id|otp|csrf|email|phone|ssn|credit.?card)$/i;
export function redact(value: unknown): any {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        secretKey.test(k) ? "[REDACTED]" : redact(v),
      ]),
    );
  if (typeof value !== "string") return value;
  if (/^\s*[\[{]/.test(value)) {
    try {
      return JSON.stringify(redact(JSON.parse(value)));
    } catch {
      /* Unstructured text follows conservative pattern redaction. */
    }
  }
  return value
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, "$1 [REDACTED]")
    .replace(
      /(^|[\r\n])(Authorization|Proxy-Authorization|Cookie|Set-Cookie):[^\r\n]*/gi,
      "$1$2: [REDACTED]",
    )
    .replace(
      /([?&](?:access_token|refresh_token|api_key|token|password|otp|session_id|csrf)=)[^&#\s]*/gi,
      "$1[REDACTED]",
    )
    .replace(
      /\b((?:access_token|refresh_token|api_key|password|passwd|secret|otp|session_id|csrf)\s*[=:]\s*)(?:"[^"]*"|'[^']*'|[^\s&,;}]+)/gi,
      "$1[REDACTED]",
    )
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[EMAIL]");
}
