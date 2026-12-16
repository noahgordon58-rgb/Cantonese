import json, sys
OUT = sys.argv[1]
d = json.load(open(f"{OUT}/syllabus.json", encoding="utf-8"))
items = {i["id"]: i for i in d["items"]}
L = []
L.append(open(__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)), "intro.md"), encoding="utf-8").read())
L.append("\n## Topic map\n")
L.append("| # | Tier | Topic | Status | Items |\n|---|---|---|---|---|")
for t in d["topics"]:
    L.append(f"| {t['order']} | {t['tier'].title()} | {t['title']} | {t['status']} | {len(t['item_ids'])} |")
for tier in d["tiers"]:
    L.append(f"\n---\n\n## {tier['name']} (loosely CEFR {tier['cefr_loose']})\n\n**What you can do at the end of this tier:** {tier['can_do']}\n")
    for t in [x for x in d["topics"] if x["tier"] == tier["id"]]:
        L.append(f"\n### {t['order']}. {t['title']}  \n*Status: {t['status']}*\n")
        L.append("**Can do:** " + "; ".join(t["can_do"]) + ".  ")
        L.append(f"**Ready for real life:** {t['scenario']}\n")
        L.append("| ID | Characters | Jyutping | English | Notes |\n|---|---|---|---|---|")
        for iid in t["item_ids"]:
            i = items[iid]
            note = i["usage_note"] or ""
            if i["jyutping_casual"]: note += f" *Casual:* {i['jyutping_casual']}."
            if i["literal"]: note += f" *Lit.:* {i['literal']}."
            if i["phrase_of_day_candidate"]: note += " ⭐ Phrase of the day."
            if i["check_with_her"]: note += f" **❓ Check:** {i['check_with_her']}"
            L.append(f"| {iid} | {i['hanzi']} | {i['jyutping']} | {i['english']} | {note.strip()} |")
        for dl in t["dialogues"]:
            L.append(f"\n**Dialogue {dl['id']}: {dl['title']}**\n")
            for ln in dl["lines"]:
                i = items[ln["item"]]
                L.append(f"- *{ln['speaker']}:* {i['hanzi']} ({i['jyutping']}) {i['english']}")
        if t["tone_pairs"]:
            L.append("\n**Tone pairs to drill:**\n")
            for p in t["tone_pairs"]:
                if p["b"]:
                    L.append(f"- {p['a'][0]} {p['a'][1]} ({p['a'][2]}) versus {p['b'][0]} {p['b'][1]} ({p['b'][2]}): {p['why']}")
                else:
                    L.append(f"- {p['a'][0]}, {p['a'][1]}: {p['why']}")
        if t["culture_notes"]:
            L.append("\n**Culture notes (need her approval):**\n")
            for c in t["culture_notes"]:
                L.append(f"- {c['text']}")
        if t.get("seasonal"):
            L.append(f"\n**Seasonal:** surface about {t['seasonal']['lead_time_weeks']} weeks before {', '.join(t['seasonal']['surface_before'])}.")
        for n in t["notes"]:
            L.append(f"\n*Note:* {n}")
open(f"{OUT}/SYLLABUS.md", "w", encoding="utf-8").write("\n".join(L) + "\n")
