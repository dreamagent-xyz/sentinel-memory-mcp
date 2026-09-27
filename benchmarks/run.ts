import { writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { cpus, totalmem } from "node:os";
import { Store } from "../src/storage/store.js";
import { confined, directory, canonical } from "../src/core.js";
import { context } from "../src/memory/context.js";
import { seedFinding } from "../tests/helpers.js";
import { analyze, triage } from "../src/security/triage.js";
import { report } from "../src/security/report.js";
import { cases } from "./cases.js";
directory("outputs");
const store = new Store("work/benchmark-" + randomUUID() + ".sqlite");
store.createProject("p", "Benchmark");
store.createProject("noise", "Unrelated project");
const start = performance.now(),
  cpu = process.cpuUsage();
const results = cases.map((c) => {
  const f = seedFinding(store, c.skill);
  f.finding = "case" + c.id;
  if (c.change) f.claims[c.change].value = c.value;
  const t = performance.now(),
    r = analyze(store, f);
  return {
    ...c,
    actual: r.classification,
    latency_ms: performance.now() - t,
    match: r.classification === c.expected,
  };
});
const confirmed = results.filter((r) => r.actual === "CONFIRMED"),
  positives = results.filter((r) => r.positive),
  negatives = results.filter((r) => !r.positive);
const timings = {
  query: [] as number[],
  graph: [] as number[],
  context: [] as number[],
};
let root = "";
let raw = "";
for (let i = 0; i < 500; i++) {
  const summary = `Endpoint resource${i} ownership check: owner A success, unrelated B denied; controls verified.`;
  const n = store.putNode({
    project: "p",
    entity: "e" + i,
    type: "ENDPOINT",
    state: "OBSERVATION",
    summary,
    content: {
      log: ("GET /resource" + i + " owner A=200 unrelated B=403. ").repeat(60),
    },
    provenance: {
      source: "MCP_TOOL_DATA",
      reference: "synthetic retrieval fixture",
    },
  });
  if (i === 0) root = n.id;
  if (i > 0 && i < 20) store.relate("p", root, "RELATED_TO", n.id);
  raw += canonical(store.node("p", n.id));
}
for (let i = 0; i < 50; i++)
  store.putTask({
    project: "p",
    task: "task" + i,
    status: i === 49 ? "OPEN" : "DONE",
    summary: "Endpoint " + i + " checked",
    next_actions: i === 49 ? ["Validate private invoice owner boundary"] : [],
  });
for (let i = 0; i < 100; i++) {
  let t = performance.now();
  store.search("p", "resource" + i, 5);
  timings.query.push(performance.now() - t);
  t = performance.now();
  store.graph("p", root, 2, 30);
  timings.graph.push(performance.now() - t);
  t = performance.now();
  context(store, "p", "resource" + i);
  timings.context.push(performance.now() - t);
}
const packet = context(store, "p");
const f = seedFinding(store);
triage(store, f);
const r = report(store, "p", "f1");
writeFileSync(confined("outputs/example-technical-report.md"), r.technical);
writeFileSync(confined("outputs/example-executive-report.md"), r.executive);
writeFileSync(
  confined("outputs/example-poc.json"),
  JSON.stringify(r.poc, null, 2),
);
const stats = (a: number[]) => ({
  p50_ms: [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.5)],
  p95_ms: [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)],
  samples: a.length,
});
let correct = 0;
for (let i = 0; i < 100; i++)
  if (store.search("p", "resource" + i, 1)[0]?.entity === "e" + i) correct++;
const usage = process.cpuUsage(cpu);
const output = {
  date: new Date().toISOString(),
  environment: {
    node: process.version,
    platform: process.platform,
    cpu: cpus()[0].model,
    logical_cpus: cpus().length,
    ram_bytes: totalmem(),
  },
  dataset: "32 synthetic claim fixtures; NOT a real-world calibration dataset",
  triage: {
    cases: results.length,
    accuracy: results.filter((r) => r.match).length / results.length,
    confirmed_precision:
      confirmed.filter((r) => r.positive).length / confirmed.length,
    confirmed_recall: confirmed.length / positives.length,
    false_positive_rate:
      confirmed.filter((r) => !r.positive).length / negatives.length,
  },
  performance: Object.fromEntries(
    Object.entries(timings).map(([k, v]) => [k, stats(v)]),
  ),
  retrieval_precision_at_1: correct / 100,
  context: {
    raw_estimated_tokens: Math.ceil(raw.length / 4),
    packet_estimated_tokens: packet.estimated_tokens,
    reduction_percent:
      100 * (1 - packet.estimated_tokens / Math.ceil(raw.length / 4)),
    estimator: "characters/4; synthetic repeated HTTP logs",
    critical_checks: {
      tasks: packet.completed_count === 49,
      next_action: packet.next_actions.includes(
        "Validate private invoice owner boundary",
      ),
    },
  },
  report: { status: r.status, gates: r.gates },
  resources: {
    rss_bytes: process.memoryUsage().rss,
    cpu_microseconds: usage.user + usage.system,
    wall_ms: performance.now() - start,
  },
  results,
};
writeFileSync(
  confined("outputs/benchmark.json"),
  JSON.stringify(output, null, 2),
);
console.log(JSON.stringify({ ...output, results: undefined }, null, 2));
store.close();
