export function cvss(vector: string) {
  const keys = ["AV", "AC", "PR", "UI", "S", "C", "I", "A"];
  const parts = vector.split("/");
  if (parts.shift() !== "CVSS:3.1" || parts.length !== 8)
    throw new Error("Expected complete CVSS:3.1 base vector");
  const m: Record<string, string> = {};
  for (const p of parts) {
    const [k, v, ...rest] = p.split(":");
    if (!keys.includes(k) || k in m || !v || rest.length)
      throw new Error("Invalid CVSS metric");
    m[k] = v;
  }
  const weights: Record<string, Record<string, number>> = {
    AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 },
    AC: { L: 0.77, H: 0.44 },
    PR:
      m.S === "C"
        ? { N: 0.85, L: 0.68, H: 0.5 }
        : { N: 0.85, L: 0.62, H: 0.27 },
    UI: { N: 0.85, R: 0.62 },
    C: { N: 0, L: 0.22, H: 0.56 },
    I: { N: 0, L: 0.22, H: 0.56 },
    A: { N: 0, L: 0.22, H: 0.56 },
  };
  if (!["U", "C"].includes(m.S)) throw new Error("Invalid scope");
  for (const k of keys.filter((k) => k !== "S"))
    if (!(m[k] in weights[k])) throw new Error("Invalid metric value");
  const w = (k: string) => weights[k][m[k]],
    iss = 1 - (1 - w("C")) * (1 - w("I")) * (1 - w("A"));
  const impact =
    m.S === "U"
      ? 6.42 * iss
      : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
  const exploitability = 8.22 * w("AV") * w("AC") * w("PR") * w("UI");
  const raw =
    impact <= 0
      ? 0
      : Math.min((m.S === "C" ? 1.08 : 1) * (impact + exploitability), 10);
  const integer = Math.round(raw * 100000),
    score =
      integer % 10000 === 0
        ? integer / 100000
        : (Math.floor(integer / 10000) + 1) / 10;
  return {
    version: "3.1",
    vector: "CVSS:3.1/" + keys.map((k) => k + ":" + m[k]).join("/"),
    score,
    rating:
      score === 0
        ? "NONE"
        : score < 4
          ? "LOW"
          : score < 7
            ? "MEDIUM"
            : score < 9
              ? "HIGH"
              : "CRITICAL",
    metrics: m,
    impact,
    exploitability,
    limitation:
      "Base score only; supplied metric values require evidence. CVSS 4.0 not implemented.",
  };
}
