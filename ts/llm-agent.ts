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
  // Tool-forcing: explicit remember/forget intent executes in code first.
  // Small local models often answer in prose without calling tools; memory
  // writes must not depend on model tool choice.
  const q = question.trim();
  const isQuestion = /\?\s*$/.test(q) || /^(what|who|when|where|why|how|is|are|do|does|did|can|could)\b/i.test(q);
  const forgetMatch = q.match(/^(?:please\s+)?(?:forget|delete|remove|erase|wipe|clear|stop tracking|do not remember|don't remember)\b[:\s]+(.+)$/i);
  if (forgetMatch && !isQuestion) {
    const topic = forgetMatch[1].replace(/\b(everything|all|about|the|that)\b/gi, "").trim().split(/\s+/)[0];
    const deleted = await baaz.forgetTopic(user, topic);
    baaz.trace("forced_forget", { session });
    return `Forgotten. Deleted ${deleted} records.`;
  }
  const saveVerb = q.match(/^(?:please\s+)?(?:remember|save|store|note|keep this|track|update|change|correct)\b[:\s]+(.+)$/i);
  const plainFact = !isQuestion && /(\b(price|charges?|costs?|fees?)\b[^.]*\d|\bsource\s*[:=]|\bfrom now\b|\bmy competitor is\b|\bwe use\b|\bi prefer\b|\b(launched|offers?|added|released|announced)\b)/i.test(q) ? q : null;
  if ((saveVerb || plainFact) && !isQuestion) {
    const body = saveVerb ? saveVerb[1] : plainFact!;
    const sourceMatch = body.match(/\bsource\s*[:=]\s*([^\s,;]+)/i);
    const tagMatch = body.match(/\btags?\s*[:=]\s*([a-z0-9_,\- ]+)/i);
    const source = sourceMatch?.[1] ?? "user-stated";
    const firstWord = body.trim().split(/\s+/)[0].replace(/[^a-z0-9_-]/gi, "").toLowerCase();
    const tags = tagMatch ? tagMatch[1].split(/[,\s]+/).filter(Boolean) : [firstWord || "competitor"];
    const content = body.replace(/\bsource\s*[:=]\s*[^\s,;]+/i, "").replace(/\btags?\s*[:=]\s*[a-z0-9_,\- ]+/i, "").trim();
    if (/^(update|change|correct)\b/i.test(q) || /\b(price is now|from now)\b/i.test(q)) {
      await baaz.forgetTopic(user, tags[0]);
    }
    const record = await baaz.remember(user, { content, tags, source });
    baaz.trace("forced_remember", { session });
    return `Saved. Record: ${JSON.stringify(record)}`;
  }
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
