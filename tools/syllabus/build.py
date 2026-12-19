import json, csv, re, sys
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content import TIERS, TOPICS, TOPIC_ORDER
from vocab import build_lexicon, tiles_for, order_of, MAX_TILES, gloss_key, tidy_gloss
from glossary import GLOSS_BY_READING

# Learning order comes from TOPIC_ORDER; every topic must appear exactly once.
_by_id = {t["id"]: t for t in TOPICS}
assert sorted(TOPIC_ORDER) == sorted(_by_id), (set(TOPIC_ORDER) ^ set(_by_id))
assert len(set(TOPIC_ORDER)) == len(TOPIC_ORDER)
TOPICS = [_by_id[i] for i in TOPIC_ORDER]

OUT = sys.argv[1]
items_out, topics_out = [], []
for order, t in enumerate(TOPICS, 1):
    ids = []
    for n, it in enumerate(t["items"], 1):
        zh, jp, en, note, check = it[:5]
        ex = it[5] if len(it) > 5 else {}
        iid = f"{t['id']}-{n:03d}"
        ids.append(iid)
        items_out.append({
            "id": iid, "topic_id": t["id"], "tier": t["tier"], "order_in_topic": n,
            "type": ex.get("type", "phrase"), "focus_word": ex.get("focus"),
            "hanzi": zh, "jyutping": jp, "jyutping_casual": ex.get("casual"),
            "english": en, "literal": ex.get("lit"), "usage_note": note or None,
            "phrase_of_day_candidate": bool(ex.get("try_on_her")),
            "content_status": "draft_needs_native_check",
            "check_with_her": check,
            "native": {"approved": False, "hanzi_override": None, "jyutping_override": None,
                        "english_override": None, "note": None},
            "audio": {"natural": None, "careful": None, "recorded_by": None},
            "learner": {"soundalike": None},
            "skills": ["listening", "speaking", "reading", "typing"],
        })
        if ex.get("label"):
            items_out[-1]["ui_label"] = ex["label"]
        if ex.get("alts"):
            items_out[-1]["_alts"] = ex["alts"]
        if ex.get("other"):
            items_out[-1]["other_ways"] = [{"hanzi": o[0], "jyutping": o[1]} for o in ex["other"]]
        if ex.get("examples"):
            items_out[-1]["_examples"] = ex["examples"]
    d = {k: v for k, v in t.items() if k != "items"}
    d.update(order=order, item_ids=ids)
    topics_out.append(d)

# ---- Vocab section: word tiles, accepted orders, pattern examples, glossary (17 Dec 2026)
lex = build_lexicon(items_out)
used_words = set()
for it in items_out:
    is_ui = it["topic_id"] == "ui"
    tiles = [] if is_ui else tiles_for(it["hanzi"], it["jyutping"], lex)
    it["tiles"] = tiles if 2 <= len(tiles) <= MAX_TILES else []
    used_words.update(gloss_key(t["h"], t["j"]) for t in tiles)
    alts = it.pop("_alts", [])
    if alts and not it["tiles"]:
        raise SystemExit(f"{it['id']}: has alternative orders but can't be tiled")
    # Accepted orders: the main one first, then alternatives (drafts until Valerie confirms).
    it["orders"] = [[t["h"] for t in it["tiles"]]] + [order_of(a, it["tiles"]) for a in alts] if it["tiles"] else []
    exs = []
    for zh, jp, en, ex_alts in it.pop("_examples", []):
        tl = tiles_for(zh, jp, lex)
        if not 2 <= len(tl) <= MAX_TILES:
            raise SystemExit(f"{it['id']}: example '{zh}' can't be tiled")
        used_words.update(gloss_key(t["h"], t["j"]) for t in tl)
        exs.append({"hanzi": zh, "jyutping": jp, "english": en, "tiles": tl, "orders": [[t["h"] for t in tl]] + [order_of(a, tl) for a in ex_alts]})
    if exs:
        it["examples"] = exs
# Keys are the word, or "word|jyutping" where one reading means something else (呢|ne1, 行|hong4).
def _meaning(k):
    if "|" in k:
        h, j = k.split("|")
        return GLOSS_BY_READING[(h, j)]
    return lex.get(k)
glossary = {k: tidy_gloss(_meaning(k)) for k in sorted(used_words) if _meaning(k)}

syllabus = {
    "schema_version": 1,
    "content_version": "0.3.0",
    "generated": "2026-12-17",
    "language": {"code": "yue-Hant-HK", "variety": "Hong Kong Cantonese", "script": "Traditional characters", "romanisation": "Jyutping (LSHK)"},
    "rules": {
        "ids_are_permanent": "Item and topic ids are never reused or renumbered. Progress is stored against ids, so new content gets new ids and retired content is marked retired, never deleted.",
        "native_override_wins": "If native.*_override is set, the app shows it instead of the draft field.",
        "skill_order": "Listening and speaking first; reading unlocks for an item once it has been spoken; typing after reading; handwriting is a later, separate track.",
    },
    "tiers": TIERS,
    "topics": topics_out,
    "items": items_out,
    "glossary": glossary,
}
with open(f"{OUT}/syllabus.json", "w", encoding="utf-8") as f:
    json.dump(syllabus, f, ensure_ascii=False, indent=2)

# Recording list
prio = {"copper": 1, "bronze": 2, "silver": 3, "gold": 4, "platinum": 5}
with open(f"{OUT}/recording_list.csv", "w", encoding="utf-8-sig", newline="") as f:
    w = csv.writer(f)
    w.writerow(["priority", "item_id", "topic", "characters", "jyutping", "english", "record", "question_for_her"])
    for it in items_out:
        t = next(x for x in topics_out if x["id"] == it["topic_id"])
        rec = "natural speed" + (" + careful/clear" if it["tier"] == "copper" else "")
        w.writerow([prio[it["tier"]], it["id"], t["title"], it["hanzi"], it["jyutping"], it["english"], rec, it["check_with_her"] or ""])
    for t in topics_out:
        for d in t["dialogues"]:
            w.writerow([prio[t["tier"]], d["id"], t["title"], " / ".join(next(i["hanzi"] for i in items_out if i["id"] == l["item"]) for l in d["lines"]), "", "Dialogue: " + d["title"], "whole dialogue at natural speed, as a real exchange (other family voices welcome)", ""])
    tone = "詩 史 試 時 市 是"
    w.writerow([1, "t01-tones", "Greetings and 'have you eaten?'", tone, "si1 si2 si3 si4 si5 si6", "The six tones on one syllable", "slow and clear, one by one", ""])
    for tier in TIERS:
        w.writerow([prio[tier["id"]], f"listen-check-{tier['id']}", "Monthly listening check", "", "", f"Unscripted chat for {tier['name']} level", "1 to 2 minutes talking naturally about something from this tier's topics, unscripted. Record 3 different ones.", ""])

# Jyutping check against PyCantonese (rime-cantonese data)
import pycantonese
mism = []
for it in items_out:
    chars = re.findall(r"[一-鿿㐀-䶿]", it["hanzi"])
    mine = re.findall(r"[a-z]+[1-6]", it["jyutping"])
    if len(chars) != len(mine):
        mism.append((it["id"], it["hanzi"], it["jyutping"], "COUNT", "")); continue
    ref = []
    for w_, j in pycantonese.characters_to_jyutping("".join(chars)):
        ref += re.findall(r"[a-z]+[1-6]", j or "") or ["?"] * len(w_)
    if len(ref) != len(mine):
        mism.append((it["id"], it["hanzi"], it["jyutping"], "REFCOUNT", " ".join(ref))); continue
    diffs = [f"{c}:{m}->{r}" for c, m, r in zip(chars, mine, ref) if m != r]
    if diffs:
        mism.append((it["id"], it["hanzi"], it["jyutping"], "DIFF", " ".join(diffs)))
for m in mism: print(*m, sep=" | ")
print(len(items_out), "items,", len(topics_out), "topics,", len(mism), "flagged")
