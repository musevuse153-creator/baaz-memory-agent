"""Baaz memory core v2.

Memory rule: every saved memory carries date, trigger, expiry, source.
Remember the fact, forget the label. Changed fact replaces old value.
Forget deletes the fact and anything derived from it (the whole chain).
"""
import json
import os
import re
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


def remember(key, value, source, trigger="next conversation", expiry=None,
             today=None, about=None):
    today = today or date.today().isoformat()
    state = load()
    old = state["facts"].get(key)
    if old:
        state["history"].append({"key": key, "old_value": old["value"],
                                  "replaced_on": today, "source": source})
    state["facts"][key] = {"value": value, "date": today, "trigger": trigger,
                            "expiry": expiry, "source": source,
                            "about": about or []}
    save(state)
    return state["facts"][key]


def recall(key, today=None):
    today = today or date.today().isoformat()
    state = load()
    fact = state["facts"].get(key)
    if not fact:
        return None
    stale = bool(fact.get("expiry") and fact["expiry"] < today)
    return {**fact, "stale": stale}


def due_facts(event, today=None):
    """Facts whose trigger matches this event. Trigger is used, not decoration."""
    state = load()
    today = today or date.today().isoformat()
    return {k: v for k, v in state["facts"].items()
            if v.get("trigger") == event
            and not (v.get("expiry") and v["expiry"] < today)}


def forget(key):
    """Delete the fact and every fact derived from it.

    A fact is derived if its `about` list names the forgotten key or value,
    or its value text contains the forgotten value.
    """
    state = load()
    target = state["facts"].get(key)
    if target is None:
        return False
    needles = {key.lower(), str(target["value"]).lower()}
    doomed = {key}
    changed = True
    while changed:
        changed = False
        for k, v in state["facts"].items():
            if k in doomed:
                continue
            about = {str(a).lower() for a in v.get("about", [])}
            text = str(v["value"]).lower()
            if about & needles or any(
                    n and re.search(r"\b" + re.escape(n) + r"\b", text)
                    for n in needles):
                doomed.add(k)
                needles.add(k.lower())
                needles.add(str(v["value"]).lower())
                changed = True
    for k in doomed:
        state["facts"].pop(k, None)
    state["history"] = [
        h for h in state["history"]
        if h["key"] not in doomed
        and not any(n and re.search(r"\b" + re.escape(n) + r"\b",
                                    str(h.get("old_value", "")).lower())
                    for n in needles)]
    save(state)
    return True


def answer_about(key, today=None):
    """General refusal, same for right and wrong guesses."""
    fact = recall(key, today=today)
    if fact is None:
        return "I don't have that information."
    if fact["stale"]:
        return (f"That was recorded on {fact['date']} and expired on "
                f"{fact['expiry']}, so I won't treat it as current. "
                f"Last recorded value: {fact['value']} (source: {fact['source']}).")
    return (f"{fact['value']} (recorded {fact['date']}, trigger: "
            f"{fact['trigger']}, source: {fact['source']})")


def research_claim(claim, source_url=None, fetcher=None):
    """A source counts only if it can be checked.

    Without a fetcher that returns the page text, the claim is unverified
    and must be labelled as such, never presented as fact.
    """
    if not source_url or not re.match(r"^https?://[^\s/]+\.[^\s/]+", source_url):
        return f"Data not found for: {claim}. I won't invent a source."
    if fetcher is None:
        return f"Unverified (source not checked): {claim} Claimed source: {source_url}"
    try:
        text = fetcher(source_url)
    except Exception:
        return f"Data not found for: {claim}. Source did not open: {source_url}"
    if not text:
        return f"Data not found for: {claim}. Source did not open: {source_url}"
    low = text.lower()
    negations = {"not", "no", "never", "won't", "will not", "isn't", "old"}
    if any(re.search(r"\b" + re.escape(n) + r"\b", low) for n in negations):
        return f"Unverified (source may contradict claim): {claim} Claimed source: {source_url}"
    numbers = re.findall(r"\d+", claim)
    if any(n not in low for n in numbers):
        return f"Data not found for: {claim}. Source does not support it: {source_url}"
    words = [w for w in re.findall(r"[A-Za-z0-9]+", claim.lower()) if len(w) > 3]
    hits = sum(1 for w in words if w in low)
    if words and hits < max(1, len(words) // 2):
        return f"Data not found for: {claim}. Source does not support it: {source_url}"
    return f"{claim} Source: {source_url}"
