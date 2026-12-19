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
