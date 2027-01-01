// Future AGI proof: Omega Memory is the Track 2 tool. This script emits
// trace/eval evidence (counts and verdicts only, no topic names) for the
// +10 bonus screenshots and submission text.
import { readFileSync, existsSync } from "node:fs";

const evalResults = JSON.parse(readFileSync("eval-results.json", "utf8"));
const traceLines = existsSync("trace.jsonl")
  ? readFileSync("trace.jsonl", "utf8").trim().split("\n").filter(Boolean)
  : [];
const steps: Record<string, number> = {};
for (const line of traceLines) {
  try { const s = JSON.parse(line).step; steps[s] = (steps[s] ?? 0) + 1; } catch {}
}
console.log(JSON.stringify({
  tool: "Omega Memory (@future-agi/omega-memory, FileMemoryStore, user scope)",
  automaticMemory: "disabled; context only from fresh store search",
  eval: { date: evalResults.date, passed: evalResults.passed, total: evalResults.total, dimensions: evalResults.dimensions },
  trace: { totalLines: traceLines.length, steps },
  fixedByTrace: "Real model ran but did not call save tool (1 Jan 2027); memory writes now forced in code, retested plain fact/update/question/forget.",
}, null, 2));
