// Writing practice (0.8.0, 19 Dec 2026): one word per card, one character at a time, with stroke
// order checked. Pure functions here, testable in Node; the screen is in views/exercises.js.
//
// Noah asked for this: a whole sentence doesn't fit in one box, and stroke order matters, so the
// app must say when a stroke is drawn out of order rather than just "wrong".

import { tileSentence } from './content.js';

const HAN = /\p{Script=Han}/u;
const PARTICLES = new Set(['呀', '啦', '喇', '㗎', '囉', '喎', '咋', '啫', '啩', '吖', '嘛', '嗎', '咩', '嘅', '吓']);
const isParticle = (w) => PARTICLES.has(w.h) || (w.h === '呢' && /^ne1/.test(w.j || ''));

const hanOnly = (s) => [...(s || '')].filter((c) => HAN.test(c)).join('');

/**
 * The words of an item that can be written, in order: [{ h, j }].
 * Sentences use their word tiles; "A / B" items give each alternative as a word; a phrase that
 * can't be split is cut into pieces of up to two characters. Sentence particles are left out
 * unless the item is nothing but a particle.
 */
export function writingWords(item, lexicon = new Set()) {
  if (!item || !item.hanzi) return [];
  let words = [];
  if (item.tiles && item.tiles.length) words = item.tiles.map((t) => ({ h: t.h, j: t.j }));
  else if (item.hanzi.includes('/')) {
    const hs = item.hanzi.split('/');
    const js = String(item.jyutping || '').split('/');
    words = hs.map((x, k) => ({ h: hanOnly(x), j: (js[k] || '').trim() }));
  } else {
    const tiles = tileSentence(item.hanzi, item.jyutping, lexicon);
    if (tiles.length) words = tiles;
    else {
      const chars = [...hanOnly(item.hanzi)];
      const syls = String(item.jyutping || '').toLowerCase().match(/[a-z]+[1-6]/g) || [];
      const lined = syls.length === chars.length;
      if (chars.length <= 4) words = [{ h: chars.join(''), j: lined ? syls.join(' ') : '' }];
      else for (let i = 0; i < chars.length; i += 2) words.push({ h: chars.slice(i, i + 2).join(''), j: lined ? syls.slice(i, i + 2).join(' ') : '' });
    }
  }
  words = words.filter((w) => w.h && [...w.h].every((c) => HAN.test(c)));
  const real = words.filter((w) => !isParticle(w));
  return real.length ? real : words;
}

/** Which word this card asks for: it moves through the words on later reviews. */
export function pickWord(words, reps = 0) {
  if (!words.length) return null;
  return { word: words[reps % words.length], index: reps % words.length };
}

// ---- Stroke order ------------------------------------------------------------------

function resample(points, n = 16) {
  if (!points || points.length < 2) return points && points.length ? Array(n).fill(points[0]) : [];
  const seg = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    seg.push(d);
    total += d;
  }
  if (!total) return Array(n).fill(points[0]);
  const out = [];
  for (let k = 0; k < n; k++) {
    let target = (total * k) / (n - 1);
    let i = 0;
    while (i < seg.length - 1 && target > seg[i]) target -= seg[i++];
    const t = seg[i] ? Math.min(1, target / seg[i]) : 0;
    const a = points[i];
    const b = points[i + 1];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Average distance between a drawn stroke and a stroke's median, either direction. */
export function strokeDistance(drawn, median) {
  const a = resample(drawn);
  const b = resample(median);
  if (!a.length || !b.length) return Infinity;
  const avg = (bb) => a.reduce((s, p, k) => s + Math.hypot(p[0] - bb[k][0], p[1] - bb[k][1]), 0) / a.length;
  return Math.min(avg(b), avg([...b].reverse()));
}

const toPairs = (pts) => (pts || []).map((p) => (Array.isArray(p) ? p : [p.x, p.y]));

/**
 * After a missed stroke: was it a stroke of the character drawn at the wrong time?
 * drawn: points of the user's stroke (character coordinates, as Hanzi Writer reports them).
 * medians: the character's stroke medians. expected: index of the stroke that was due.
 * Returns { kind: 'later', stroke } when it matches a stroke that comes later,
 *         { kind: 'again', stroke } when it repeats one already drawn, or null (just a miss).
 */
export function orderSlip(drawn, medians, expected) {
  const pts = toPairs(drawn);
  if (pts.length < 2 || !medians || !medians.length) return null;
  const d = medians.map((m) => strokeDistance(pts, m));
  let best = -1;
  d.forEach((v, k) => { if (best < 0 || v < d[best]) best = k; });
  if (best < 0 || best === expected) return null;
  // Close to that stroke, and clearly closer to it than to the one that was due.
  if (d[best] > 160 || d[best] > 0.6 * d[expected]) return null;
  return { kind: best > expected ? 'later' : 'again', stroke: best };
}

/**
 * Grade one word. Order matters most: any stroke out of order caps the result at 'close',
 * two or more is 'again'. "Show me" is 'again' too.
 * totals: { strokes, misses, orderSlips, shown }
 */
export function gradeWriting({ strokes = 1, misses = 0, orderSlips = 0, shown = false }) {
  if (shown || orderSlips >= 2) return 'again';
  if (misses > Math.max(2, strokes * 0.3)) return 'again';
  if (orderSlips === 1 || misses > Math.max(1, strokes * 0.15)) return 'close';
  return 'good';
}

// ---- Marking a freely written character (0.8.1) --------------------------------------
// Noah, 19 Dec: let him write the whole character without interruption, then mark the order
// and show how it should have been done.

/** Longest increasing run (not necessarily contiguous) of values: their positions. */
function lisPositions(vals) {
  const n = vals.length;
  const len = new Array(n).fill(1);
  const prev = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < i; k++) if (vals[k] < vals[i] && len[k] + 1 > len[i]) { len[i] = len[k] + 1; prev[i] = k; }
  }
  let end = -1;
  for (let i = 0; i < n; i++) if (end < 0 || len[i] > len[end]) end = i;
  const keep = new Set();
  for (let i = end; i >= 0; i = prev[i]) keep.add(i);
  return keep;
}

/**
 * Compare the strokes he drew with the character's strokes.
 * drawn: array of strokes, each an array of [x, y] in character coordinates (Hanzi Writer's:
 * 0..1024 across, y up from -124 to 900). medians: the character's stroke medians.
 * Returns {
 *   strokes: per drawn stroke { stroke: index it matched or null, order: 'ok'|'early'|'late'|null, backwards },
 *   missing: indices of the character's strokes he didn't draw,
 *   orderSlips: drawn strokes out of order, extra: drawn strokes that matched nothing }.
 */
export function markCharacter(drawn, medians, { threshold = 230 } = {}) {
  const pairs = [];
  drawn.forEach((d, i) => {
    if (!d || d.length < 2) return;
    medians.forEach((m, j) => pairs.push({ i, j, dist: strokeDistance(d, m) }));
  });
  pairs.sort((a, b) => a.dist - b.dist);
  const byDrawn = new Map();
  const used = new Set();
  for (const p of pairs) {
    if (p.dist > threshold || byDrawn.has(p.i) || used.has(p.j)) continue;
    byDrawn.set(p.i, p.j);
    used.add(p.j);
  }
  const matchedIdx = drawn.map((_, i) => i).filter((i) => byDrawn.has(i));
  const keep = lisPositions(matchedIdx.map((i) => byDrawn.get(i)));
  const inOrder = new Set(matchedIdx.filter((_, k) => keep.has(k)));
  const strokes = drawn.map((d, i) => {
    if (!byDrawn.has(i)) return { stroke: null, order: null, backwards: false };
    const j = byDrawn.get(i);
    const m = medians[j];
    const fwd = strokeDistanceOneWay(d, m);
    const back = strokeDistanceOneWay(d, [...m].reverse());
    let order = 'ok';
    if (!inOrder.has(i)) {
      // Drawn before strokes that should come first, or after ones that should come later.
      const earlierDrawnLater = matchedIdx.some((k) => k > i && byDrawn.get(k) < j);
      order = earlierDrawnLater ? 'early' : 'late';
    }
    return { stroke: j, order, backwards: back + 40 < fwd };
  });
  const missing = medians.map((_, j) => j).filter((j) => !used.has(j));
  return {
    strokes,
    missing,
    orderSlips: strokes.filter((s) => s.order === 'early' || s.order === 'late').length,
    extra: strokes.filter((s) => s.stroke == null).length,
    backwards: strokes.filter((s) => s.backwards).length,
  };
}

function strokeDistanceOneWay(drawn, median) {
  const a = resample(drawn);
  const b = resample(median);
  if (!a.length || !b.length) return Infinity;
  return a.reduce((s, p, k) => s + Math.hypot(p[0] - b[k][0], p[1] - b[k][1]), 0) / a.length;
}

/**
 * Grade a word from its characters' marks. Order matters most: one stroke out of order caps the
 * word at 'close', two or more is 'again'. A shape it can't recognise (strokes missing or extra)
 * or looking at the written character first is 'again'.
 */
export function gradeMarks(marks, { peeked = false } = {}) {
  const strokes = marks.reduce((s, m) => s + m.strokes.length + m.missing.length, 0) || 1;
  const slips = marks.reduce((s, m) => s + m.orderSlips, 0);
  const wrongShape = marks.reduce((s, m) => s + m.missing.length + m.extra, 0);
  return gradeWriting({ strokes, orderSlips: slips, misses: wrongShape, shown: peeked });
}

// ---- Reading multiple choice (0.8.2, Noah 20 Dec) ------------------------------------------

/** Reading cards take turns: pick the meaning from four, then read it aloud and check yourself. */
export function readingFormat(reps = 0) {
  return reps % 2 === 0 ? 'choice' : 'aloud';
}

/**
 * Three wrong meanings to go with the right one: distinct, never the same as the answer, from
 * the pool (meanings of words or phrases he has met first, then any). Order of the pool is kept
 * apart from the random pick, so the caller decides what counts as "met".
 */
export function meaningChoices(answer, metPool, anyPool = [], n = 3, rand = Math.random) {
  const norm = (x) => String(x || '').trim().toLowerCase();
  const seen = new Set([norm(answer)]);
  const out = [];
  for (const pool of [metPool, anyPool]) {
    const left = pool.filter((x) => x && !seen.has(norm(x)));
    while (out.length < n && left.length) {
      const k = Math.floor(rand() * left.length);
      const pick = left.splice(k, 1)[0];
      if (seen.has(norm(pick))) continue;
      seen.add(norm(pick));
      out.push(pick);
    }
  }
  return out;
}
