# Word tiles, accepted word orders and glosses for the Vocab section (17 Dec 2026).
import json, os, re
from glossary import GLOSS

HAN = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\U00020000-\U0002ffff]")
SYL = re.compile(r"[a-z]+[1-6]")
MAX_TILES = 9


def build_lexicon(items):
    """Words a sentence may be split into: the glossary, single-word syllabus items, focus words
    and the short words from Noah's notebook. Returns {hanzi: english or None}."""
    lex = dict(GLOSS)
    for it in items:
        zh = it["hanzi"] or ""
        if it.get("type") == "word" and re.fullmatch(f"(?:{HAN.pattern}){{2,4}}", zh):
            lex.setdefault(zh, it["english"])
        fw = it.get("focus_word") or ""
        if re.fullmatch(f"(?:{HAN.pattern}){{1,4}}", fw):
            lex.setdefault(fw, None)
    starter = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "content", "starter-words.json")
    if os.path.exists(starter):
        for w in json.load(open(starter, encoding="utf-8")):
            zh = (w.get("hanzi") or "").strip()
            if re.fullmatch(f"(?:{HAN.pattern}){{2,3}}", zh):
                lex.setdefault(zh, w.get("english"))
    return lex


def tiles_for(hanzi, jyutping, lex):
    """Split a sentence into word tiles [{h, j}] by longest match against the lexicon.
    Returns [] when the sentence can't be tiled (alternatives with '/', '...', English words,
    or characters and syllables that don't line up)."""
    if not hanzi or not jyutping or "/" in hanzi or "…" in hanzi or "..." in hanzi or re.search(r"[A-Za-z]", hanzi):
        return []
    chars = HAN.findall(hanzi)
    syls = SYL.findall(jyutping)
    if not chars or len(chars) != len(syls):
        return []
    out, i = [], 0
    while i < len(chars):
        for n in (4, 3, 2, 1):
            w = "".join(chars[i:i + n])
            if len(w) == n and (n == 1 or w in lex):
                out.append({"h": w, "j": " ".join(syls[i:i + n])})
                i += n
                break
    return out


def order_of(text, tiles):
    """Express an alternative sentence as an order of the given tiles (list of tile hanzi).
    Raises ValueError if it doesn't use exactly the same tiles."""
    chars = "".join(HAN.findall(text))
    pool = [t["h"] for t in tiles]

    def solve(rest, left):
        if not rest:
            return [] if not left else None
        for k, w in enumerate(left):
            if rest.startswith(w) and w not in left[:k]:
                r = solve(rest[len(w):], left[:k] + left[k + 1:])
                if r is not None:
                    return [w] + r
        return None

    got = solve(chars, pool)
    if got is None:
        raise ValueError(f"'{text}' is not a reordering of tiles {pool}")
    return got
