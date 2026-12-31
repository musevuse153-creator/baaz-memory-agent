import { BaazAgent } from "./agent.ts";
import assert from "node:assert";
import { rmSync, readFileSync } from "node:fs";

rmSync("agent-store.json", { force: true });
rmSync("trace.jsonl", { force: true });
const a = new BaazAgent("agent-store.json", "trace.jsonl");

// tag and source are mandatory
await assert.rejects(() => a.remember("judge-a", { content: "x", tags: [], source: "user" }));
console.log("tag required: PASS");

await a.remember("judge-a", { content: "Competitor Wati price Rs 999/month",
  tags: ["wati"], source: "pricing page", trigger: "renewal week" });
await a.remember("judge-a", { content: "The green-logo rival raised broadcast charges",
  tags: ["wati"], source: "user note" });

let ctx = await a.buildContext("judge-a", "competitor price");
assert(ctx.includes("Wati"));
console.log("context from store: PASS");

// paraphrase record dies with the topic because the tag carries it
const n = await a.forgetTopic("judge-a", "wati");
assert(n >= 2, `deleted ${n}`);
ctx = await a.buildContext("judge-a", "competitor price broadcast rival");
assert(!ctx.toLowerCase().includes("wati") && !ctx.includes("green-logo"), ctx);
console.log("paraphrase forget via tag, context clean: PASS");

assert(a.researchClaim("price dropped to 999").includes("Data not found"));
assert(a.researchClaim("price is 999", "https://example.com/p").includes("Unverified"));
assert(a.researchClaim("price dropped to 999", "https://example.com/p",
  "price will not drop, 999 is old").includes("Unverified"));
console.log("source discipline: PASS");

const trace = readFileSync("trace.jsonl", "utf8").trim().split("\n");
assert(trace.length >= 5);
console.log(`trace steps recorded: ${trace.length} PASS`);
console.log("ALL AGENT TESTS PASS");
