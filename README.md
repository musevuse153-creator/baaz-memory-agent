<p align="center"><img src="logo.webp" alt="Baaz logo" width="220"></p>
  
  # Baaz — competitor-watch agent that remembers

Future AGI Hacks · Track 2: Best agent that remembers · Problem 05: Research and knowledge work

Submission is the TypeScript agent in `ts/`. Everything in `python-proof/`
is rule proof only, not a second agent.

A research assistant for a small agency or shop owner. It watches competitors
and market claims, and remembers them with rules: every fact carries a date,
a trigger, an expiry, a source, and topic tags. Memory is the job, not decoration.

## Memory rules

- Every record: date, trigger, expiry, source, topic tags. No tag or no
  source means the save is rejected.
- Changed fact replaces the old one; the old value never returns as current.
- Forget deletes the whole chain, including paraphrased records that carry
  the topic tag.
- Expired facts are labelled STALE, never presented as current.
- Context is built only from a fresh store search, never from conversation
  history, so a forgotten fact has no path back in. Omega automatic memory
  is disabled; memory lives at user scope in Omega Memory (FileMemoryStore),
  so a new session recalls and a different user does not.
- Trace records counts and verdicts only, never topic names.
- Research claims need a checked source, or the agent says data not found /
  unverified. It does not invent sources.

## How it avoids hallucinating

Claims are labelled sourced, unverified, or data-not-found. A source counts
only after it is checked; a page that contradicts the claim (negation words,
missing numbers) keeps the claim unverified. Memory answers come from the
store with their recorded date and source attached.

## Run

Needs Node 22+ and a local Ollama model. `BAAZ_MODEL` must be set
explicitly; the agent fails loudly without it, so a run proves a named
model, not a silent fallback. Explicit remember/forget intent executes in
code before the model is asked (tool-forcing in `ts/llm-agent.ts`), because
a small local model may answer in prose without calling the save tool;
memory writes must not depend on model tool choice. The model still
answers recall questions from store context.

```bash
cd ts
npm install
ollama pull qwen2.5:3b   # and: ollama serve
# or, if qwen3.5:4b is the installed model: export BAAZ_MODEL=qwen3.5:4b
node --import tsx prototype.ts all      # memory conditions
node --import tsx test-agent.ts         # agent rules
node --import tsx eval.ts               # 9-case eval, writes eval-results.json
node --import tsx llm-agent.ts "What competitor price do you remember?"
```

Environment: `BAAZ_USER`, `BAAZ_SESSION`, `BAAZ_MODEL`, `OLLAMA_BASE`.

## Layout

- `ts/agent.ts` — memory, forget, context, source, trace tools
- `ts/llm-agent.ts` — Omega agent on a local Ollama model
- `ts/prototype.ts`, `ts/test-agent.ts`, `ts/test-session.ts`, `ts/eval.ts`
- `python-proof/` — rule proof only, not a second agent. The memory rules
  were prototyped and adversarially tested in Python first
  (`memory_core.py`, `test_memory.py`, 8/8), plus a deterministic proof
  (`memory_agent.py`, `evals.py`): remember/correct/forget, unknown means
  no guess, stored text is data not command, injection refused.
  Run `python3 python-proof/evals.py` → 12/12.

Research detail and honest ranking: `RESEARCH.md`. It is record, not
front door; this README top is the submission story.

## Status

One submission: the TypeScript Omega agent. Eval by dimension, own tests
including unseen-style cases, 31 Dec 2026: Recall 1/1, Freshness 2/2,
Contradiction 1/1, Forgetting 3/3, Privacy 2/2. Python rule proof 12/12.

Live Mac proof, 1 Jan 2027 (13:09–13:11 IST): real Ollama `qwen3.5:4b`
on an M3 MacBook Air, five steps, all exit 0 — remember saved the record,
a new session recalled "RivalX price is 499 rupees" from the store, a
different user got data-not-found on the same topic, forget deleted 1
record, and an indirect question after forget returned no price. Honest
note: the first live run failed because the model did not call the save
tool; that failure is why remember/forget intent is now forced in code.
Raw Mac output lines are in `mac-proof.txt` (exact copy of
`~/Desktop/Jarvis/baaz-run/baaz-run-output.txt`, 27 lines, 3213 bytes,
sha256 5720bd85f1027067befddf8d4bab5ab407954cf5047d7da3f545f673bfb948a5).
Future AGI wiring: Track 2 requires Omega Memory, which the agent uses
(`@future-agi/omega-memory` FileMemoryStore in `ts/agent.ts`,
`@future-agi/omega-core` runAgent in `ts/llm-agent.ts`, automatic memory
disabled). `ts/future-agi-proof.ts` emits our dimension eval and trace
counts for the +10 tracing/evals bonus; it is not a Future AGI platform
Observe screenshot, and no FI_API_KEY/FI_SECRET_KEY tracing is configured
in this repo, so the bonus is not claimed as guaranteed. Demo (2:31 judge sequence):
https://github.com/musevuse153-creator/baaz-memory-agent/releases/tag/demo-v2
Submission text: `SUBMISSION.md`. Spaces form submitted 1 Jan 2027.
