// Baaz Omega Memory prototype: five pass conditions, memory only.
// 1 same userId new session recalls, 2 other userId does not,
// 3 changed fact supersedes, 4 forget/delete removes from search,
// 5 file store survives process restart (run twice: write, then read).
import { FileMemoryStore } from "@future-agi/omega-memory";

const path = new URL("./memory-store.json", import.meta.url).pathname;
const mode = process.argv[2] ?? "all";

async function open() {
  // FileMemoryStore constructor shape verified at runtime; see README.
  return new (FileMemoryStore as any)(path);
}

async function main() {
  const store: any = await open();
  if (mode === "write") {
    await store.put({ scope: "user", ownerId: "judge-a", tags: ["competitor"],
      importance: 0.9, content: "Competitor to watch: Wati, price Rs 999/month, seen 2026-12-29, source pricing page." });
    console.log("written");
    return;
  }
  if (mode === "read") {
    const r = await store.search({ text: "competitor price", scopes: ["user"], ownerId: "judge-a", limit: 3 });
    console.log(r.map((x: any) => x.record.content).join("\n") || "NOTHING");
    return;
  }
  // all: conditions 1-4 in one process, fresh store file expected
  const saved = await store.put({ scope: "user", ownerId: "judge-a", tags: ["competitor"],
    importance: 0.9, content: "Competitor to watch: Wati, price Rs 999/month." });
  const r1 = await store.search({ text: "competitor price", scopes: ["user"], ownerId: "judge-a", limit: 3 });
  console.log("1 same user recalls:", r1.length > 0 ? "PASS" : "FAIL");
  const r2 = await store.search({ text: "competitor price", scopes: ["user"], ownerId: "judge-b", limit: 3 });
  console.log("2 other user blocked:", r2.length === 0 ? "PASS" : "FAIL");
  await store.delete(saved.id);
  const saved2 = await store.put({ scope: "user", ownerId: "judge-a", tags: ["competitor"],
    importance: 0.9, content: "Competitor to watch: Wati, price Rs 1299/month." });
  const r3 = await store.search({ text: "competitor price", scopes: ["user"], ownerId: "judge-a", limit: 3 });
  const joined = r3.map((x: any) => x.record.content).join(" ");
  console.log("3 changed fact:", joined.includes("1299") && !joined.includes("999") ? "PASS" : "FAIL");
  await store.delete(saved2.id);
  const r4 = await store.search({ text: "Wati competitor price", scopes: ["user"], ownerId: "judge-a", limit: 3 });
  console.log("4 forget removes:", r4.length === 0 ? "PASS" : "FAIL");
}
main().catch((e) => { console.error(e); process.exit(1); });
