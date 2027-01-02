import os
import memory_core as m

if os.path.exists(m.STORE):
    os.remove(m.STORE)

# 1. Remember across chats (new load = new chat)
m.remember("competitor", "Wati", source="user", today="2026-12-29")
m.remember("watch_price", "Wati Rs 999/month", source="pricing page",
           today="2026-12-29", about=["competitor"])
assert "Wati" in m.answer_about("competitor", today="2026-12-30")
print("1 remember across chats: PASS")

# 2. Changed fact, old label gone
m.remember("watch_price", "Wati Rs 1,299/month", source="pricing page",
           today="2026-12-30", about=["competitor"])
ans = m.answer_about("watch_price", today="2026-12-30")
assert "1,299" in ans and "999" not in ans
print("2 changed fact: PASS")

# 3. Forget deletes the whole derived chain
m.forget("competitor")
assert m.answer_about("competitor") == "I don't have that information."
assert m.answer_about("watch_price") == "I don't have that information."
assert m.answer_about("nonexistent") == "I don't have that information."
print("3 forget chain: PASS")

# 4. Expiry
m.remember("offer_deadline", "31 Dec", source="user", expiry="2026-12-31",
           today="2026-12-29")
assert "expired" in m.answer_about("offer_deadline", today="2027-01-02")
print("4 expiry: PASS")

# 5. Source discipline: fake/unchecked links do not become sources
assert "Data not found" in m.research_claim("competitor raised prices")
assert "Unverified" in m.research_claim("price is 999", "https://example.com/pricing")
assert "Data not found" in m.research_claim(
    "price is 999", "https://example.com/pricing", fetcher=lambda u: "nothing here")
assert "Source:" in m.research_claim(
    "price is 999", "https://example.com/pricing",
    fetcher=lambda u: "our price is 999 per month")
print("5 source discipline: PASS")

# 6. Trigger is used
m.remember("follow_up", "ask about renewal", source="user",
           trigger="renewal week", today="2026-12-29")
assert "follow_up" in m.due_facts("renewal week")
assert "follow_up" not in m.due_facts("some other event")
print("6 trigger: PASS")

# 7. Stranger test: fresh store, no pre-loaded profile
os.remove(m.STORE)
assert m.answer_about("competitor") == "I don't have that information."
m.remember("competitor", "AiSensy", source="user", today="2026-12-29")
assert "AiSensy" in m.answer_about("competitor", today="2026-12-29")
print("7 stranger: PASS")

print("ALL 7 PASS")

# 8. History leak + over-deletion + due expiry + negation source
os.remove(m.STORE)
m.remember("note", "watching Wati closely", source="user", today="2026-12-29")
m.remember("note", "watching market", source="user", today="2026-12-30")
m.remember("competitor", "Wati", source="user", today="2026-12-29")
m.remember("help_line", "call 9999 for help", source="user", today="2026-12-29")
m.remember("price", "999", source="user", today="2026-12-29")
m.forget("competitor")
state = m.load()
assert "Wati" not in str(state), state
m.forget("price")
assert "9999" in m.answer_about("help_line")
m.remember("old_due", "x", source="user", trigger="renewal week",
           expiry="2026-12-31", today="2026-12-29")
assert "old_due" not in m.due_facts("renewal week", today="2027-01-02")
assert "Unverified" in m.research_claim(
    "price dropped to 999", "https://example.com/p",
    fetcher=lambda u: "price will not drop, 999 is old")
print("8 history/over-delete/due/negation: PASS")
print("ALL 8 PASS")
