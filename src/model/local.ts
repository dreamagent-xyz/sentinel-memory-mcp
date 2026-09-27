import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { confined, ROOT } from "../core.js";
export const candidates = [
  "onnx-community/Qwen3-0.6B-ONNX",
  "HuggingFaceTB/SmolLM2-1.7B-Instruct",
] as const;
export interface ModelSpec {
  id: string;
  revision: string;
  dtype: "q4";
  license: string;
}
export function specs(): ModelSpec[] {
  return JSON.parse(readFileSync(confined("models/manifest.json"), "utf8"));
}
let active = false;
export async function runLocal(
  spec: ModelSpec,
  prompt: string,
  options: { download?: boolean; timeoutMs?: number; tokens?: number } = {},
) {
  if (active) throw new Error("Model is busy; use deterministic fallback");
  if (
    !candidates.includes(spec.id as any) ||
    !/^[a-f0-9]{40}$/.test(spec.revision)
  )
    throw new Error("Unapproved model or unpinned revision");
  if (prompt.length > 16000) throw new Error("Model input too large");
  active = true;
  try {
    return await new Promise<{
      text: string;
      latency_ms: number;
      rss_bytes: number;
      cpu_microseconds: number;
    }>((resolve, reject) => {
      const worker = fork(new URL("./worker.js", import.meta.url), [], {
        cwd: ROOT,
        execArgv: ["--max-old-space-size=512"],
        stdio: ["ignore", "ignore", "ignore", "ipc"],
        windowsHide: true,
      });
      let settled = false;
      const finish = () => {
        settled = true;
        clearTimeout(timer);
        worker.kill();
      };
      const timer = setTimeout(() => {
        finish();
        reject(new Error("Model process deadline exceeded"));
      }, options.timeoutMs ?? 90000);
      worker.once("message", (msg: any) => {
        finish();
        msg.error ? reject(new Error(msg.error)) : resolve(msg);
      });
      worker.once("error", (e) => {
        finish();
        reject(e);
      });
      worker.once("exit", () => {
        if (!settled) {
          finish();
          reject(new Error("Model process exited without a result"));
        }
      });
      worker.send({ spec, prompt, ...options });
    });
  } finally {
    active = false;
  }
}
export async function configuredGenerator(prompt: string) {
  const name = process.env.SENTINEL_MODEL;
  const spec = specs().find((s) => s.id === name);
  if (!spec) throw new Error("Configured model not installed");
  return (await runLocal(spec, prompt)).text;
}
