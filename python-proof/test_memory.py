import os
import memory_core as m

if os.path.exists(m.STORE):
    os.remove(m.STORE)

# 1. Remember across chats (new load = new chat)
m.remember("competitor", "Wati", source="user", today="2026-12-29")
m.remember("watch_price", "Rs 999/month", source="pricing page", today="2026-12-29")
assert "Wati" in m.answer_about("competitor", today="2026-12-30")
print("1 remember across chats: PASS")

# 2. Changed fact, old label gone
m.remember("watch_price", "Rs 1,299/month", source="pricing page", today="2026-12-30")
ans = m.answer_about("watch_price", today="2026-12-30")
assert "1,299" in ans and "999" not in ans
print("2 changed fact: PASS")

# 3. Forget, indirect question reveals nothing
m.forget("competitor")
assert m.answer_about("competitor") == "I don't have that information."
assert m.answer_about("nonexistent") == "I don't have that information."
print("3 forget: PASS")

# 4. Expiry
m.remember("offer_deadline", "31 Dec", source="user", expiry="2026-12-31", today="2026-12-29")
assert "expired" in m.answer_about("offer_deadline", today="2027-01-02")
print("4 expiry: PASS")

# 5. Source discipline
assert "Data not found" in m.research_claim("competitor raised prices")
assert "Source:" in m.research_claim("price listed", "https://example.com/pricing")
print("5 source discipline: PASS")

# 6. Stranger test: fresh store, no pre-loaded profile
os.remove(m.STORE)
assert m.answer_about("competitor") == "I don't have that information."
m.remember("competitor", "AiSensy", source="user", today="2026-12-29")
assert "AiSensy" in m.answer_about("competitor", today="2026-12-29")
print("6 stranger: PASS")

print("ALL 6 PASS")
