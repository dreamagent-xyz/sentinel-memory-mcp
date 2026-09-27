import { directory, confined } from "../core.js";
const workerData: any = await new Promise((resolve) =>
  process.once("message", resolve),
);
const respond = (value: unknown) =>
  process.send?.(value as any, () => process.exit(0));
try {
  const { pipeline, env } = await import("@huggingface/transformers");
  env.cacheDir = directory("models/cache");
  env.localModelPath = directory("models/cache");
  env.allowRemoteModels = workerData.download === true;
  env.allowLocalModels = true;
  const start = performance.now(),
    cpu = process.cpuUsage();
  const modelPath = workerData.download
    ? workerData.spec.id
    : confined(
        "models/cache/" + workerData.spec.id + "/" + workerData.spec.revision,
      );
  const generate = await pipeline("text-generation", modelPath, {
    revision: workerData.spec.revision,
    dtype: workerData.spec.dtype,
    device: "cpu",
    local_files_only: !workerData.download,
    session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
  });
  const output: any = await generate(
    [{ role: "user", content: workerData.prompt + "\n/no_think" }],
    {
      max_new_tokens: workerData.tokens ?? 160,
      do_sample: false,
      return_full_text: false,
    },
  );
  const generated = output[0].generated_text;
  const text =
    typeof generated === "string"
      ? generated
      : generated[generated.length - 1].content;
  const used = process.cpuUsage(cpu);
  respond({
    text,
    latency_ms: performance.now() - start,
    rss_bytes: process.memoryUsage().rss,
    cpu_microseconds: used.user + used.system,
  });
} catch (e) {
  respond({ error: e instanceof Error ? e.message : String(e) });
}
