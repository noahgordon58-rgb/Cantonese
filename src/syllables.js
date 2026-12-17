// Per-syllable tone feedback. Pure maths, testable in Node.
//
// How it works, and its limits (also in docs/KNOWN_ISSUES.md):
//  1. Find where each syllable is. Voiceless consonants (s, f, h, k, t, p, c, z...) leave short
//     gaps in the pitch track. If the gaps split the recording into exactly as many voiced runs
//     as there are syllables, each run is a syllable. Otherwise the pitch line is aligned to the
//     textbook tone pattern (dynamic time warping), then each boundary is snapped to a nearby gap.
//     Syllables that start with m, n, ng, l, j, w or a vowel run straight into each other, so
//     those boundaries are estimates.
//  2. Judge each syllable against its textbook tone shape (from the Jyutping, so her corrections
//     count): does it rise, fall or stay level the way the tone does, and is it higher or lower
//     than the syllables around it the way the tones are? This is a judgement on shape and
//     relative height only. It doesn't know whether the consonants and vowels were right, and
//     sentence particles (aa3, laa1, ge3...) are not marked, because their pitch shifts with mood.

import { median, mean, dtwPath, toSemitones } from './pitch.js';
import { parseJyutping, isChecked, TONE_SHAPES, TONE_NAMES, chaoToSemitones } from './tones.js';
import { spell } from './spelling.js';

const MIN_FRAMES = 3;
const SNAP_FRAMES = 8;
const PARTICLES = new Set(['aa', 'laa', 'lo', 'ge', 'gaa', 'ga', 'wo', 'ne', 'me', 'maa', 'ze', 'zek', 'bo', 'gwaa', 'aak', 'ho', 'le', 'lok', 'zaa', 'gaak']);

export const SYLLABLE_RULES = {
  risingMin: { 2: 1.5, 5: 0.6 }, // a rising tone that rises less than this (semitones) "stayed flat"
  tone5TooMuch: 4.5, // tone 5 rises a little; more than this sounds like tone 2
  levelRise: 2.0, // a level or falling tone that rises more than this "went up"
  levelFall: -2.5, // tones 3 and 6 that fall more than this "dropped" (tone 1 may fall)
  tone4Rise: 1.0,
  heightOff: 2.6, // relative height difference that counts as too high / too low
  heightOffAlone: 3.0, // one syllable on its own, against the learner's usual pitch
};

function voicedRuns(frames) {
  const runs = [];
  let start = -1;
  for (let i = 0; i <= frames.length; i++) {
    const v = i < frames.length && frames[i].hz > 0;
    if (v && start < 0) start = i;
    if (!v && start >= 0) {
      if (i - start >= MIN_FRAMES) runs.push([start, i - 1]);
      start = -1;
    }
  }
  return runs;
}

/** Textbook template with syllable bounds: { st, bounds: [[from, to), ...] }. */
function template(sylls, points = 10) {
  const st = [];
  const bounds = [];
  for (const s of sylls) {
    const [a, b] = TONE_SHAPES[s.tone];
    const n = isChecked(s.base) ? Math.max(3, Math.round(points * 0.6)) : points;
    const from = st.length;
    for (let i = 0; i < n; i++) st.push(chaoToSemitones(a + ((b - a) * i) / (n - 1)));
    bounds.push([from, st.length]);
  }
  return { st, bounds };
}

/**
 * Find each syllable in a pitch track. frames: [{ t, hz }] (hz 0 when unvoiced).
 * Returns [{ i0, i1 }] frame ranges, one per syllable, or null if there's no voice.
 */
export function segmentSyllables(frames, sylls) {
  const runs = voicedRuns(frames);
  if (!runs.length || !sylls.length) return null;
  if (runs.length === sylls.length) return runs.map(([i0, i1]) => ({ i0, i1 }));
  if (sylls.length === 1) return [{ i0: runs[0][0], i1: runs[runs.length - 1][1] }];

  // Voiced frames in order, and the frame each came from.
  const idx = [];
  for (const [a, b] of runs) for (let i = a; i <= b; i++) if (frames[i].hz > 0) idx.push(i);
  const hz = idx.map((i) => frames[i].hz);
  let v = toSemitones(hz, median(hz));
  const mv = mean(v);
  v = v.map((x) => x - mv);
  const tpl = template(sylls);
  const mt = mean(tpl.st);
  const t = tpl.st.map((x) => x - mt);
  const owner = new Array(t.length);
  tpl.bounds.forEach(([a, b], k) => {
    for (let j = a; j < b; j++) owner[j] = k;
  });
  const segs = sylls.map(() => ({ i0: Infinity, i1: -Infinity }));
  for (const [i, j] of dtwPath(v, t)) {
    const s = segs[owner[j]];
    s.i0 = Math.min(s.i0, idx[i]);
    s.i1 = Math.max(s.i1, idx[i]);
  }
  // Fill any syllable the alignment skipped with an empty range at its neighbour's edge.
  for (let k = 0; k < segs.length; k++) {
    if (Number.isFinite(segs[k].i0)) continue;
    const prev = k > 0 ? segs[k - 1].i1 : runs[0][0];
    segs[k] = { i0: prev, i1: prev };
  }
  // Snap boundaries to a voicing gap close by: a voiceless consonant is a reliable edge.
  const gaps = [];
  for (let r = 1; r < runs.length; r++) gaps.push([runs[r - 1][1] + 1, runs[r][0] - 1]);
  for (let k = 0; k < segs.length - 1; k++) {
    const edge = (segs[k].i1 + segs[k + 1].i0) / 2;
    let bestGap = null;
    for (const g of gaps) {
      const d = Math.abs((g[0] + g[1]) / 2 - edge);
      if (d <= SNAP_FRAMES && (!bestGap || d < bestGap.d)) bestGap = { g, d };
    }
    if (bestGap && bestGap.g[0] - 1 >= segs[k].i0 && bestGap.g[1] + 1 <= segs[k + 1].i1) {
      segs[k].i1 = bestGap.g[0] - 1;
      segs[k + 1].i0 = bestGap.g[1] + 1;
    }
  }
  return segs;
}

/**
 * Judge each syllable. frames from the pitch tracker; jyutping of the phrase.
 * centreHz: the learner's usual pitch (or this attempt's median); absolute: true once the app
 * knows the learner's usual pitch well enough to judge the height of a syllable said alone.
 * Returns [{ text, tone, ok: true | false | null, issue, note, t0, t1 }] (t0/t1 in seconds).
 */
export function judgeSyllables(frames, jyutping, { centreHz, absolute = false } = {}) {
  const sylls = parseJyutping(jyutping).filter((s) => s.tone);
  if (!sylls.length) return [];
  const segs = segmentSyllables(frames, sylls);
  if (!segs) return sylls.map((s) => unknown(s, null));
  const voicedAll = frames.filter((f) => f.hz > 0).map((f) => f.hz);
  const centre = centreHz || median(voicedAll);
  const R = SYLLABLE_RULES;

  const measured = segs.map((seg, k) => {
    const s = sylls[k];
    const hz = frames.slice(seg.i0, seg.i1 + 1).filter((f) => f.hz > 0).map((f) => f.hz);
    const t0 = Math.max(0, (frames[seg.i0] ? frames[seg.i0].t : 0) - 0.05);
    const t1 = (frames[seg.i1] ? frames[seg.i1].t : t0) + 0.05 + 0.04;
    if (hz.length < MIN_FRAMES) return { s, t0, t1, hz: null };
    const st = toSemitones(hz, centre);
    const third = Math.max(1, Math.floor(st.length / 3));
    const start = mean(st.slice(0, third));
    const end = mean(st.slice(-third));
    const [a, b] = TONE_SHAPES[s.tone];
    return { s, t0, t1, hz, delta: end - start, level: median(st), expDelta: chaoToSemitones(b) - chaoToSemitones(a), expLevel: (chaoToSemitones(a) + chaoToSemitones(b)) / 2 };
  });

  const isParticle = (m, k) => sylls.length > 1 && k === sylls.length - 1 && PARTICLES.has(m.s.base);
  const judged = measured.filter((m, k) => m.hz && !isParticle(m, k));
  const relAtt = judged.length >= 2 ? median(judged.map((m) => m.level)) : null;
  const relExp = judged.length >= 2 ? median(judged.map((m) => m.expLevel)) : null;

  return measured.map((m, k) => {
    const { s, t0, t1 } = m;
    if (!m.hz) return unknown(s, { t0, t1 });
    if (isParticle(m, k)) return { text: s.text, tone: s.tone, ok: null, issue: 'particle', note: `${spell(s.base)}: a sentence particle. Its pitch shifts with mood, so it isn't marked.`, t0, t1 };
    const issue = shapeIssue(s.tone, m.delta, R) || heightIssue(m, relAtt, relExp, absolute, R);
    return { text: s.text, tone: s.tone, ok: !issue, issue, note: issue ? noteFor(s, issue, m.delta) : `${spell(s.base)}: ✓ ${TONE_NAMES[s.tone]}.`, t0, t1, delta: m.delta, level: m.level };
  });
}

function shapeIssue(tone, delta, R) {
  if (tone === 2 || tone === 5) {
    if (delta < R.risingMin[tone]) return 'flat';
    if (tone === 5 && delta > R.tone5TooMuch) return 'too-much-rise';
    return null;
  }
  if (tone === 4) return delta > R.tone4Rise ? 'rose' : null;
  if (delta > R.levelRise) return 'rose';
  if (tone !== 1 && delta < R.levelFall) return 'fell';
  return null;
}

function heightIssue(m, relAtt, relExp, absolute, R) {
  let diff = null;
  let limit = R.heightOff;
  if (relAtt != null) diff = m.level - relAtt - (m.expLevel - relExp);
  else if (absolute) {
    diff = m.level - m.expLevel;
    limit = R.heightOffAlone;
  }
  if (diff == null) return null;
  if (diff > limit) return 'high';
  if (diff < -limit) return 'low';
  return null;
}

const LEVEL_WORD = { 1: 'high', 3: 'in the middle', 6: 'low' };

function noteFor(s, issue, delta) {
  const t = spell(s.base);
  switch (issue) {
    case 'rose':
      return s.tone === 4 ? `${t}: you went up; it should start low and fall.` : `${t}: you went up; it should stay ${LEVEL_WORD[s.tone]} and flat.`;
    case 'fell':
      return `${t}: you dropped; it should stay ${LEVEL_WORD[s.tone]} and flat.`;
    case 'flat':
      return `${t}: it should rise ${s.tone === 5 ? 'a little, from low' : 'from the middle to high'}; yours ${delta < -1.5 ? 'fell' : 'stayed flat'}.`;
    case 'too-much-rise':
      return `${t}: you rose a lot; it should rise only a little, from low. A big rise is tone 2.`;
    case 'high':
      return `${t}: pitched too high; it's ${TONE_NAMES[s.tone]}.`;
    case 'low':
      return `${t}: pitched too low; it's ${TONE_NAMES[s.tone]}.`;
    default:
      return `${t}: check the tone (${TONE_NAMES[s.tone]}).`;
  }
}

function unknown(s, times) {
  return { text: s.text, tone: s.tone, ok: null, issue: 'unclear', note: `${spell(s.base)}: couldn't hear this one clearly.`, t0: times ? times.t0 : null, t1: times ? times.t1 : null };
}

