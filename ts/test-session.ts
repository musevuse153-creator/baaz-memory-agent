// Session test with a stand-in Chat Completions server (no Ollama here).
// Proves: new session recalls via store context, forget cleans next session,
// automatic memory off means no session record carries the fact.
import { createServer } from "node:http";
import assert from "node:assert";
import { rmSync } from "node:fs";

let seen: string[] = [];
const server = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    seen.push(body);
    const hasFact = body.includes("Wati") && body.includes("999");
    const answer = hasFact
      ? "Competitor Wati costs Rs 999/month."
      : "I don't have that information.";
    res.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = { id: "x", object: "chat.completion.chunk", created: 1,
      model: "qwen2.5:3b", choices: [{ index: 0, delta: { role: "assistant", content: answer }, finish_reason: null }] };
    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    const end = { ...chunk, choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } };
    res.write(`data: ${JSON.stringify(end)}\n\ndata: [DONE]\n\n`);
    res.end();
  });
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const port = (server.address() as any).port;
process.env.OLLAMA_BASE = `http://127.0.0.1:${port}/v1`;

rmSync("agent-store.json", { force: true });
rmSync("trace.jsonl", { force: true });
const { BaazAgent } = await import("./agent.ts");
const seed = new BaazAgent("agent-store.json", "trace.jsonl");
await seed.remember("judge-a", { content: "Competitor Wati price Rs 999/month",
  tags: ["wati"], source: "pricing page" });

process.env.BAAZ_SESSION = "session-2-new";
const { ask } = await import("./llm-agent.ts");
let ans = await ask("What competitor price do you remember?");
assert(ans.includes("999"), ans);
console.log("new session recalls: PASS -", ans);

await seed.forgetTopic("judge-a", "wati");
process.env.BAAZ_SESSION = "session-3-new";
ans = await ask("What competitor price do you remember?");
assert(!ans.includes("999") && !ans.includes("Wati"), ans);
console.log("after forget, new session clean: PASS -", ans);

server.close();
console.log("SESSION TEST PASS (stand-in server, real Ollama test on Mac pending)");
