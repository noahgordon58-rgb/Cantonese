# Word tiles, accepted word orders and glosses for the Vocab section (17 Dec 2026).
import json, os, re
from glossary import GLOSS, GLOSS_BY_READING

HAN = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\U00020000-\U0002ffff]")
SYL = re.compile(r"[a-z]+[1-6]")
MAX_TILES = 9


def build_lexicon(items):
    """Words a sentence may be split into: the glossary and single-word syllabus items.
    Returns {hanzi: english or None}.
    Noah's notebook entries are NOT used (19 Dec 2026): many are short phrases (我諗, 個鐘, 嚟咗,
    唔開心) that made sentences split in the wrong places, e.g. 一個鐘頭 as 一|個鐘|頭. Focus words are
    left out for the same reason (邊個嘅)."""
    lex = dict(GLOSS)
    for it in items:
        zh = it["hanzi"] or ""
        if it.get("type") == "word" and re.fullmatch(f"(?:{HAN.pattern}){{2,4}}", zh):
            lex.setdefault(zh, it["english"])
    return lex


PROPER = {"I", "Hong", "Octopus", "Saturday", "Cantonese", "Macau", "Chiu", "Mid-Autumn", "New", "MTR"}


def tidy_gloss(text):
    """Meanings taken from item English start lower case like the rest, unless a name leads."""
    if not text:
        return text
    first = text.split()[0]
    return text if first in PROPER else text[0].lower() + text[1:]


def gloss_key(h, j):
    """Glossary key for a tile: the reading-specific one when that word has another meaning."""
    return f"{h}|{j}" if (h, j) in GLOSS_BY_READING else h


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
    # Fewest tiles wins, and a single character with no meaning of its own costs extra, so
    # 唔得閒 splits 唔|得閒 rather than 唔得|閒. Same rule as tileSentence in src/content.js.
    n_chars = len(chars)
    best = [None] * (n_chars + 1)
    best[n_chars] = (0, [])
    for i in range(n_chars - 1, -1, -1):
        for n in (4, 3, 2, 1):
            if i + n > n_chars or best[i + n] is None:
                continue
            w = "".join(chars[i:i + n])
            if n > 1 and w not in lex:
                continue
            cost = 1 + (2 if n == 1 and w not in lex else 0) + best[i + n][0]
            if best[i] is None or cost < best[i][0]:
                best[i] = (cost, [(i, n)] + best[i + n][1])
    return [{"h": "".join(chars[i:i + n]), "j": " ".join(syls[i:i + n])} for i, n in best[0][1]]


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
