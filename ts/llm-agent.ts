// Baaz LLM agent: Omega + Ollama local model, automatic memory OFF.
// Context comes only from BaazAgent.buildContext (fresh store search).
import { agent, runAgent, tool, chatCompletionsModel } from "@future-agi/omega-core";
import { BaazAgent } from "./agent.ts";

const baaz = new BaazAgent("agent-store.json", "trace.jsonl");
const user = process.env.BAAZ_USER ?? "judge-a";
const session = process.env.BAAZ_SESSION ?? "session-1";

const rememberTool = tool({
  name: "remember_fact",
  description: "Save a fact about a competitor or market. Topic tags and source are required.",
  inputSchema: { content: "string", tags: "string[]", source: "string" },
  execute: async (i: any) => { await baaz.remember(user, i); return "saved"; },
});
const forgetTool = tool({
  name: "forget_topic",
  description: "Forget everything about a topic, including paraphrased records with that tag.",
  inputSchema: { topic: "string" },
  execute: async (i: any) => `deleted ${await baaz.forgetTopic(user, i.topic)} records`,
});

export async function ask(question: string) {
  const modelName = process.env.BAAZ_MODEL;
  if (!modelName) {
    throw new Error("BAAZ_MODEL is not set. Set it explicitly, e.g. BAAZ_MODEL=qwen3.5:4b or BAAZ_MODEL=qwen2.5:3b, so the run proves a named model, not a silent fallback.");
  }
  console.error(`Baaz model: ${modelName} base: ${process.env.OLLAMA_BASE ?? "http://localhost:11434/v1"} user: ${user} session: ${session}`);
  const model = chatCompletionsModel({
    id: "local", baseUrl: process.env.OLLAMA_BASE ?? "http://localhost:11434/v1",
    model: modelName,
  } as any);
  const context = await baaz.buildContext(user, question);
  const a = agent({
    name: "Baaz competitor watch",
    instructions: `You are a competitor-watch research assistant for a small agency owner.
Rules: save facts only with topic tags and a source. Every claim needs a real source or say data not found.
Never present stale facts as current. If you do not know, say so.
${context}`,
    model: (model as any).id, tools: [rememberTool, forgetTool],
    memory: { enabled: false },
  } as any);
  baaz.trace("ask", { session });
  const result: any = await runAgent(a, question, { providers: [model] } as any);
  return result.content;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(await ask(process.argv.slice(2).join(" ") || "What do you remember?"));
}
