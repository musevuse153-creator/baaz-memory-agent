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

Needs Node 22+ and a local Ollama model that calls tools. `BAAZ_MODEL`
must be set explicitly; the agent fails loudly without it, so a run proves
a named model, not a silent fallback. On a machine where Ollama already
has qwen3.5:4b, set `BAAZ_MODEL=qwen3.5:4b`; tool-calling on that model is
exactly what the live run must prove, since session wiring so far was
verified against a stand-in server, not a real model.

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
Contradiction 1/1, Forgetting 3/3, Privacy 2/2. Python rule proof 12/12. Session wiring verified against a stand-in
Chat Completions server; live Ollama run is the remaining check. Future AGI
eval/trace wiring is bonus, after the entry itself is proven.
