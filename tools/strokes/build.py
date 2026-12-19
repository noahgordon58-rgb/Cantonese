"""Stroke data for the writing exercise (19 Dec 2026).

Copies the stroke-order data the app needs from the hanzi-writer-data npm package (derived from
Make Me a Hanzi; Arphic Public Licence) into vendor/hanzi/, one JSON file per character, and builds
the Cantonese-only characters that package lacks (佢, 咗, 嘅 ...) by joining a left-hand part from a
character that has it with the right-hand part from another. Run after adding new syllabus content:

    npm pack hanzi-writer-data@2.0.1   (then unpack to DATA_DIR)
    curl -LO https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt
    python3 tools/strokes/build.py DATA_DIR/package DICTIONARY_TXT

Characters it can't find or build are listed; the app falls back to free drawing for those.
"""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT = os.path.join(ROOT, "vendor", "hanzi")
HAN = re.compile(r"[\u3400-\u9fff\U00020000-\U0002ffff]")
NUM = re.compile(r"-?\d+(?:\.\d+)?")

# Cantonese characters missing from hanzi-writer-data: (left part, donor for the left part, right part).
# Decompositions from the CJKVI IDS list. 冇 and 攰 are special-cased below.
COMPOSE = {
    "㗎": ("口", "吃", "架"), "佢": ("亻", "他", "巨"), "咁": ("口", "吃", "甘"), "咗": ("口", "吃", "左"),
    "哋": ("口", "吃", "地"), "唞": ("口", "吃", "抖"), "啩": ("口", "吃", "卦"), "啱": ("口", "吃", "岩"),
    "啲": ("口", "吃", "的"), "喎": ("口", "吃", "咼"), "喺": ("口", "吃", "係"), "嗰": ("口", "吃", "個"),
    "噉": ("口", "吃", "敢"), "嚟": ("口", "吃", "黎"), "嫲": ("女", "媽", "麻"), "搵": ("扌", "抱", "𥁕"),
    "攞": ("扌", "抱", "羅"), "枱": ("木", "林", "台"), "櫈": ("木", "林", "凳"), "諗": ("言", "語", "念"),
    "餸": ("飠", "飯", "送"), "攰": ("支", None, "力"),
}

RIGHT_DONOR = {"𥁕": "溫"}


def load(data_dir, ch):
    p = os.path.join(data_dir, f"{ch}.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None


def xform_path(path, f):
    nums = [float(n) for n in NUM.findall(path)]
    pts = iter(f(nums[i], nums[i + 1]) for i in range(0, len(nums), 2))
    flat = iter(v for xy in pts for v in xy)
    return NUM.sub(lambda m: f"{round(next(flat))}", path)


def bbox(points):
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    return min(xs), min(ys), max(xs), max(ys)


def part(data, dic_entry, which):
    """Strokes and medians of one half of a left-right character, by Make Me a Hanzi's matches."""
    idx = [i for i, m in enumerate(dic_entry["matches"]) if m and m[0] == which]
    return [data["strokes"][i] for i in idx], [data["medians"][i] for i in idx]


def fit(strokes, medians, box):
    """Scale whole-character strokes into box (x0, y0, x1, y1)."""
    allpts = [p for m in medians for p in m]
    for s in strokes:
        nums = [float(n) for n in NUM.findall(s)]
        allpts += [(nums[i], nums[i + 1]) for i in range(0, len(nums), 2)]
    sx0, sy0, sx1, sy1 = bbox(allpts)
    x0, y0, x1, y1 = box
    f = lambda x, y: (x0 + (x - sx0) * (x1 - x0) / max(1, sx1 - sx0), y0 + (y - sy0) * (y1 - y0) / max(1, sy1 - sy0))
    return [xform_path(s, f) for s in strokes], [[[round(v) for v in f(*p)] for p in m] for m in medians]


def right_part(data_dir, dic, comp, box):
    """The right half: from a left-right character that already has comp on the right, else comp scaled."""
    for ch, e in dic.items():
        if re.fullmatch(f"⿰.{re.escape(comp)}", e.get("decomposition", "")) and all(e["matches"]):
            d = load(data_dir, ch)
            if d:
                return part(d, e, 1)
    if comp in RIGHT_DONOR:  # a part with no character of its own: take it from a character that has it
        donor = RIGHT_DONOR[comp]
        return part(load(data_dir, donor), dic[donor], 1)
    d = load(data_dir, comp)
    if not d:
        return None
    return fit(d["strokes"], d["medians"], box)


def compose(data_dir, dic, ch):
    if ch == "冇":  # 有 without the two inner strokes of 月
        d = load(data_dir, "有")
        return {"strokes": d["strokes"][:4], "medians": d["medians"][:4], "radStrokes": [], "composed": True}
    left, donor, right = COMPOSE[ch]
    if ch == "攰":  # 支 on the left, 力 on the right (approximate shape, real stroke order)
        a, b = load(data_dir, "支"), load(data_dir, "力")
        ls, lm = fit(a["strokes"], a["medians"], (60, -60, 560, 800))
        rs, rm = fit(b["strokes"], b["medians"], (560, 120, 960, 800))
        return {"strokes": ls + rs, "medians": lm + rm, "radStrokes": list(range(len(ls))), "composed": True}
    dd = load(data_dir, donor)
    ls, lm = part(dd, dic[donor], 0)
    rs0, rm0 = part(dd, dic[donor], 1)
    x0, y0, x1, y1 = bbox([p for m in rm0 for p in m])
    _, _, lx1, _ = bbox([p for m in lm for p in m])
    box = (max(lx1 + 60, x0 - 40), -40, 980, 820)
    got = right_part(data_dir, dic, right, box)
    if not got:
        return None
    rs, rm = got
    return {"strokes": ls + rs, "medians": lm + rm, "radStrokes": list(range(len(ls))), "composed": True}


def wanted_chars():
    text = ""
    syl = json.load(open(os.path.join(ROOT, "content", "syllabus.json"), encoding="utf-8"))
    for it in syl["items"]:
        text += it.get("hanzi") or ""
        for e in it.get("examples") or []:
            text += e.get("hanzi") or ""
    for w in json.load(open(os.path.join(ROOT, "content", "starter-words.json"), encoding="utf-8")):
        text += w.get("hanzi") or ""
    return sorted(set(HAN.findall(text)))


def main(data_dir, dict_path):
    dic = {}
    for line in open(dict_path, encoding="utf-8"):
        e = json.loads(line)
        dic[e["character"]] = e
    os.makedirs(OUT, exist_ok=True)
    missing = []
    chars = wanted_chars()
    for ch in chars:
        d = load(data_dir, ch)
        if d is None and ch in COMPOSE or ch == "冇":
            d = compose(data_dir, dic, ch)
        if d is None:
            missing.append(ch)
            continue
        json.dump(d, open(os.path.join(OUT, f"{ch}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{len(chars) - len(missing)} of {len(chars)} characters written to vendor/hanzi/")
    if missing:
        print("No stroke data (free drawing instead):", "".join(missing))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
