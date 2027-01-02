// Baaz agent skeleton: tools + trace, no LLM key needed.
// Rules: every record carries date, trigger, expiry, source, topic tags.
// Forgotten facts never enter context: context is built only from a fresh
// store search, never from conversation history.
import { FileMemoryStore } from "@future-agi/omega-memory";
import { appendFileSync } from "node:fs";

export type Fact = {
  content: string; tags: string[]; source: string;
  trigger?: string; expiry?: string;
};

export class BaazAgent {
  store: any;
  tracePath: string;
  constructor(storePath: string, tracePath = "trace.jsonl") {
    this.store = new (FileMemoryStore as any)(storePath);
    this.tracePath = tracePath;
  }
  trace(step: string, data: unknown) {
    appendFileSync(this.tracePath,
      JSON.stringify({ ts: new Date().toISOString(), step, data }) + "\n");
  }
  async remember(user: string, fact: Fact) {
    if (!fact.tags?.length) throw new Error("topic tag is required on every record");
    if (!fact.source) throw new Error("source is required on every record");
    const today = new Date().toISOString().slice(0, 10);
    const content = `${fact.content} [recorded ${today}, trigger: ${fact.trigger ?? "next conversation"}, expiry: ${fact.expiry ?? "none"}, source: ${fact.source}]`;
    const saved = await this.store.put({ scope: "user", ownerId: user,
      tags: fact.tags.map((t) => t.toLowerCase()), importance: 0.9, content });
    this.trace("remember", { user, tagCount: fact.tags.length });
    return saved;
  }
  async recall(user: string, query: string) {
    const hits = await this.store.search({ text: query, scopes: ["user"], ownerId: user, limit: 5 });
    this.trace("recall", { user, hits: hits.length });
    const today = new Date().toISOString().slice(0, 10);
    return hits.map((h: any) => h.record.content).map((c: string) => {
      const m = c.match(/expiry: (\d{4}-\d{2}-\d{2})/);
      return m && m[1] < today ? `[STALE, expired ${m[1]}] ${c}` : c;
    });
  }
  async buildContext(user: string, query: string) {
    // Only fresh store results enter context. No history, so a forgotten
    // fact has no path back in. Expired facts stay visible in recall()
    // with a STALE label, but never enter context as current facts.
    const facts = (await this.recall(user, query))
      .filter((f) => !f.startsWith("[STALE,"));
    return facts.length ? `Known facts:\n- ${facts.join("\n- ")}` : "Known facts: none.";
  }
  async forgetTopic(user: string, topic: string) {
    const hits = await this.store.search({ text: topic, scopes: ["user"], ownerId: user, limit: 50 });
    let n = 0;
    for (const h of hits) {
      const text = h.record.content.toLowerCase();
      const tags = (h.record.tags ?? []).map((t: string) => t.toLowerCase());
      // Escape the topic: "C++" or "node.js" are literal text, not regex.
      // Lookarounds instead of \b, which fails beside "++"; they also keep
      // "java" from matching inside "javascript".
      const escaped = topic.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const topicRe = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "u");
      if (topicRe.test(text) || tags.includes(topic.toLowerCase())) {
        await this.store.delete(h.record.id); n++;
      }
    }
    this.trace("forget", { user, deleted: n });
    return n;
  }
  researchClaim(claim: string, sourceUrl?: string, pageText?: string) {
    if (!sourceUrl || !/^https?:\/\/[^\s/]+\.[^\s/]+/.test(sourceUrl)) {
      this.trace("claim", { verdict: "data-not-found" });
      return `Data not found for: ${claim}. I won't invent a source.`;
    }
    if (pageText === undefined) {
      this.trace("claim", { verdict: "unverified" });
      return `Unverified (source not checked): ${claim} Claimed source: ${sourceUrl}`;
    }
    const low = pageText.toLowerCase();
    if (/\b(not|never|won't|isn't|old)\b/.test(low)) {
      this.trace("claim", { verdict: "unverified-contradiction" });
      return `Unverified (source may contradict claim): ${claim} Claimed source: ${sourceUrl}`;
    }
    const numbers = claim.match(/\d+/g) ?? [];
    if (numbers.some((n) => !low.includes(n))) {
      this.trace("claim", { verdict: "data-not-found" });
      return `Data not found for: ${claim}. Source does not support it: ${sourceUrl}`;
    }
    this.trace("claim", { verdict: "sourced" });
    return `${claim} Source: ${sourceUrl}`;
  }
}
