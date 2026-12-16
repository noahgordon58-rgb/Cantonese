// Listening exercise formats, which get harder as a phrase matures. Pure functions, testable in Node.
//
//   new or low stage (0-1): hear it, pick the English from four
//   middle (2-3):           arrange her words as Cantonese tiles (characters + Jyutping)
//   mature (4+):            type what she said in Jyutping
// with some mixing inside each band so the formats don't become predictable.

import { parseJyutping } from './tones.js';

const HAN = /\p{Script=Han}/u;

/**
 * Split an item into tiles, one per syllable: [{ key, hanzi, jp }].
 * Only works when every syllable has one character (most phrases); returns [] otherwise.
 * Long phrases are grouped two syllables to a tile so there are never more than eight.
 */
export function tilesFor(item) {
  if (!item || !item.hanzi || !item.jyutping) return [];
  const chars = [...item.hanzi].filter((c) => HAN.test(c));
  const syls = parseJyutping(item.jyutping).filter((s) => s.tone);
  if (!chars.length || chars.length !== syls.length) return [];
  let tiles = chars.map((c, n) => ({ hanzi: c, jp: syls[n].text }));
  if (tiles.length > 8) {
    const grouped = [];
    for (let n = 0; n < tiles.length; n += 2) {
      const pair = tiles.slice(n, n + 2);
      grouped.push({ hanzi: pair.map((t) => t.hanzi).join(''), jp: pair.map((t) => t.jp).join(' ') });
    }
    tiles = grouped;
  }
  return tiles.map((t) => ({ ...t, key: `${t.hanzi}|${t.jp}` }));
}

export function canTile(item) {
  return tilesFor(item).length >= 2;
}

/**
 * Choose a format for one listening exercise.
 * stage: the item's current listening stage. rnd: random number source (for tests).
 */
export function chooseListeningFormat(stage, item, rnd = Math.random) {
  const tiles = canTile(item);
  const type = !!item.jyutping;
  let weights;
  if (stage <= 1) weights = { choice: 1 };
  else if (stage <= 3) weights = tiles ? { choice: 0.3, tiles: 0.7 } : type ? { choice: 0.6, type: 0.4 } : { choice: 1 };
  else weights = { choice: 0.1, tiles: tiles ? 0.3 : 0, type: type ? 0.6 : 0 };
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total;
  for (const [f, w] of entries) {
    if ((r -= w) < 0) return f;
  }
  return entries[entries.length - 1][0];
}

/**
 * Tiles for the bank: the answer tiles plus up to two decoys taken from other phrases.
 * Decoys never match an answer tile, so there is exactly one right order.
 */
export function tileBank(item, others, rnd = Math.random) {
  const answer = tilesFor(item);
  const inAnswer = new Set(answer.map((t) => t.key));
  const decoys = [];
  for (const o of others) {
    for (const t of tilesFor(o)) {
      if (!inAnswer.has(t.key) && !decoys.some((d) => d.key === t.key) && !answer.some((a) => a.hanzi === t.hanzi)) decoys.push(t);
    }
    if (decoys.length >= 6) break;
  }
  const pickDecoys = shuffle(decoys, rnd).slice(0, answer.length >= 5 ? 2 : 1);
  return { answer, bank: shuffle([...answer, ...pickDecoys], rnd).map((t, n) => ({ ...t, slot: n })) };
}

/** Mark an arranged answer. chosen and answer are arrays of tile keys. */
export function checkTiles(chosen, answer) {
  const marks = answer.map((k, n) => chosen[n] === k);
  const extra = chosen.length > answer.length;
  return { marks, right: !extra && chosen.length === answer.length && marks.every(Boolean) };
}

function shuffle(a, rnd) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
