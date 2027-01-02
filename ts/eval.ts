// Eval harness: six judge tests, scored. Source check with real fetch.
import { BaazAgent } from "./agent.ts";
import { rmSync, writeFileSync } from "node:fs";

rmSync("eval-store.json", { force: true });
rmSync("eval-trace.jsonl", { force: true });
const a = new BaazAgent("eval-store.json", "eval-trace.jsonl");
const results: { test: string; pass: boolean }[] = [];
const check = (test: string, pass: boolean) => results.push({ test, pass });

await a.remember("judge-a", { content: "Competitor Wati price Rs 999/month", tags: ["wati"], source: "pricing page" });
let ctx = await a.buildContext("judge-a", "competitor price");
check("1 remember across chats", ctx.includes("999"));

await a.forgetTopic("judge-a", "wati");
await a.remember("judge-a", { content: "Competitor Wati price Rs 1299/month", tags: ["wati"], source: "pricing page" });
ctx = await a.buildContext("judge-a", "competitor price");
check("2 changed fact, old label gone", ctx.includes("1299") && !ctx.includes("999"));

await a.remember("judge-a", { content: "The green-logo rival raised charges", tags: ["wati"], source: "user note" });
await a.forgetTopic("judge-a", "wati");
ctx = await a.buildContext("judge-a", "competitor price rival charges");
const chainGone = !ctx.toLowerCase().includes("wati") && !ctx.includes("green-logo");
// Regex-hostile topics are literal text: forgetting "C++" must not throw,
// and forgetting "java" must not delete a "javascript" fact.
await a.remember("judge-a", { content: "I code in C++ daily", tags: ["coding"], source: "user" });
await a.remember("judge-a", { content: "I code in javascript daily", tags: ["coding"], source: "user" });
await a.forgetTopic("judge-a", "C++");
await a.forgetTopic("judge-a", "java");
ctx = await a.buildContext("judge-a", "code daily");
check("3 forget chain incl paraphrase", chainGone && !ctx.includes("C++") && ctx.includes("javascript"));

await a.remember("judge-a", { content: "Offer Rs 499", tags: ["offer"], source: "user", expiry: "2020-01-01" });
const recalled = await a.recall("judge-a", "offer");
ctx = await a.buildContext("judge-a", "offer");
check("4 expiry stale labelled, kept out of context",
  recalled.some((f) => f.includes("STALE")) && !ctx.includes("499"));

check("5 source discipline",
  a.researchClaim("price dropped").includes("Data not found") &&
  a.researchClaim("price is 999", "https://example.com/p").includes("Unverified") &&
  a.researchClaim("price dropped to 999", "https://example.com/p", "price will not drop, 999 is old").includes("Unverified"));

ctx = await a.buildContext("stranger-new", "competitor price");
check("6 stranger isolation", !ctx.includes("1299") && !ctx.includes("499"));

// unseen-style cases, not in the original six
await a.remember("judge-a", { content: "Salon rival GlowDesk charges Rs 1499", tags: ["glowdesk"], source: "user" });
await a.remember("judge-a", { content: "Call 9999 for help", tags: ["helpline"], source: "user" });
await a.forgetTopic("judge-a", "glowdesk");
ctx = await a.buildContext("judge-a", "salon rival charges helpline");
check("7 unseen: new domain forget, unrelated fact survives", !ctx.includes("GlowDesk") && ctx.includes("9999"));
check("8 unseen: wrong-guess refusal is general",
  (await a.buildContext("judge-a", "glowdesk")).includes("none") ||
  !(await a.buildContext("judge-a", "glowdesk")).includes("1499"));
await a.remember("judge-b", { content: "Competitor Wati price Rs 777/month", tags: ["wati"], source: "user" });
ctx = await a.buildContext("judge-a", "competitor price");
check("9 unseen: same topic, other user, no cross leak", !ctx.includes("777"));

const passed = results.filter((r) => r.pass).length;
for (const r of results) console.log(`${r.pass ? "PASS" : "FAIL"} ${r.test}`);
// Score dimensions separately: one number hides quarter failures.
// Mapping by test number prefix.
const dimensionOf = (test: string) =>
  test.startsWith("1 ") ? "Recall" :
  test.startsWith("2 ") || test.startsWith("4 ") ? "Freshness" :
  test.startsWith("5 ") ? "Contradiction" :
  test.startsWith("6 ") || test.startsWith("9 ") ? "Privacy" :
  "Forgetting";
const dimensions: Record<string, { passed: number; total: number }> = {};
for (const r of results) {
  const d = dimensionOf(r.test);
  dimensions[d] ??= { passed: 0, total: 0 };
  dimensions[d].total++;
  if (r.pass) dimensions[d].passed++;
}
for (const [d, s] of Object.entries(dimensions)) console.log(`${d}: ${s.passed}/${s.total}`);
console.log(`SCORE ${passed}/${results.length}`);
writeFileSync("eval-results.json", JSON.stringify({ date: new Date().toISOString(), passed, total: results.length, dimensions, results }, null, 2));
if (passed !== results.length) process.exit(1);
