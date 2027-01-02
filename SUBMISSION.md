# Submission text — Baaz (submitted 1 Jan 2027)

Team: Baaz (solo) · Track 2: Best agent that remembers ($500)
Problem 05: Research and knowledge work
Deadline: conflicting official wordings — the Future AGI guide says
7 Jan 2027, 11:59 PM IST, while the Spaces dashboard showed
15 Jan 2027, 11:59 PM IST (editable until then). Treat the dashboard
date as final proof; do not rely on either without re-checking it.
Repo: https://github.com/musevuse153-creator/baaz-memory-agent
Demo: https://github.com/musevuse153-creator/baaz-memory-agent/releases/download/demo-v2/demo-v2.mp4
Release page: https://github.com/musevuse153-creator/baaz-memory-agent/releases/tag/demo-v2
(2:31 judge-sequence cut, demo-v2.mp4, 2,572,331 bytes, sha256 fc61270c…aca1.
Release demo-v1 must NOT be used: verified 1 Jan 2027 it is 43s, old
Python city sequence.)

## Title
Baaz — competitor-watch agent that remembers, corrects, and really forgets

## One-liner
A competitor-watch research assistant whose memory is the job: every fact
carries date, trigger, expiry, source and topic tags; changed facts replace
old values; forget deletes the whole chain; a different user gets nothing.

## Stack
TypeScript, Future AGI Omega Memory (FileMemoryStore, user scope, automatic
memory disabled), local Ollama qwen3.5:4b. Context is built only from a fresh
store search, never conversation history, so a forgotten fact has no path back.

## How it avoids hallucinating
No tag or no source means the save is rejected. Expired facts are labelled
STALE, never current. Research claims need a checked source or the agent says
data not found / unverified. Explicit remember/forget intent executes in code
before the model (tool-forcing, ts/llm-agent.ts) because a small local model
may answer in prose without calling the save tool — memory writes must not
depend on model tool choice.

## Proof
- Eval by dimension, fresh run 2 Jan 2027 from a clean clone
  (ts/eval-results.json): Recall 1/1, Freshness 2/2, Contradiction 1/1,
  Forgetting 3/3, Privacy 2/2 (9/9). Python proof: test_memory 8/8,
  evals 12/12.
- Live Mac proof, 1 Jan 2027 13:09–13:11 IST, real Ollama qwen3.5:4b on M3
  MacBook Air, five steps all exit 0: remember saved the record; new session
  recalled "RivalX price is 499 rupees"; different user got data-not-found on
  the same topic; forget deleted 1 record; indirect question after forget
  returned no price.
- Raw Mac output: mac-proof.txt (exact 27-line copy, sha256
  5720bd85f1027067befddf8d4bab5ab407954cf5047d7da3f545f673bfb948a5).
- Future AGI wiring: Track 2 requires Omega Memory; agent uses
  @future-agi/omega-memory FileMemoryStore (ts/agent.ts) and
  @future-agi/omega-core runAgent (ts/llm-agent.ts), automatic memory
  disabled. ts/future-agi-proof.ts emits dimension eval + trace counts for
  the +10 bonus; no FI platform Observe screenshot / FI keys in repo, so
  bonus not claimed as guaranteed.
- Honest note: the first live run failed because the model did not call the
  save tool; that dated failure is why remember/forget is forced in code.

## Disclosure
No pre-15 December work; built 29 Dec 2026 onward for this hackathon.

## Submitted
Spaces form submitted/updated 1 Jan 2027 13:57 IST, team Baaz eligible,
with the demo-v2 link above.
