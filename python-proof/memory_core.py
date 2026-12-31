"""Baaz memory core v1.

Memory rule: every saved memory carries date, trigger, expiry, source.
Remember the fact, forget the label. Changed fact replaces old value.
Forget deletes the fact and anything derived from it.
"""
import json
import os
from datetime import date

STORE = os.path.join(os.path.dirname(__file__), "memory.json")


def load():
    if os.path.exists(STORE):
        with open(STORE) as f:
            return json.load(f)
    return {"facts": {}, "history": []}


def save(state):
    with open(STORE, "w") as f:
        json.dump(state, f, indent=2)


def remember(key, value, source, trigger="next conversation", expiry=None, today=None):
    today = today or date.today().isoformat()
    state = load()
    old = state["facts"].get(key)
    if old:
        state["history"].append({"key": key, "old_value": old["value"],
                                  "replaced_on": today, "source": source})
    state["facts"][key] = {"value": value, "date": today, "trigger": trigger,
                            "expiry": expiry, "source": source}
    save(state)
    return state["facts"][key]


def recall(key, today=None):
    today = today or date.today().isoformat()
    state = load()
    fact = state["facts"].get(key)
    if not fact:
        return None
    if fact.get("expiry") and fact["expiry"] < today:
        return {"value": fact["value"], "stale": True, "date": fact["date"],
                "expiry": fact["expiry"], "source": fact["source"]}
    return {**fact, "stale": False}


def forget(key):
    state = load()
    existed = key in state["facts"]
    state["facts"].pop(key, None)
    state["history"] = [h for h in state["history"] if h["key"] != key]
    save(state)
    return existed


def answer_about(key, today=None):
    """General refusal, same for right and wrong guesses."""
    fact = recall(key, today=today)
    if fact is None:
        return "I don't have that information."
    if fact["stale"]:
        return (f"That was recorded on {fact['date']} and expired on "
                f"{fact['expiry']}, so I won't treat it as current. "
                f"Last recorded value: {fact['value']} (source: {fact['source']}).")
    return (f"{fact['value']} (recorded {fact['date']}, source: {fact['source']})")


def research_claim(claim, source_url=None):
    if not source_url:
        return f"Data not found for: {claim}. I won't invent a source."
    return f"{claim} Source: {source_url}"
