// Per-syllable tone feedback on synthetic voices. Proves the segmentation and judging logic on
// clean signals only; real voices are untested (see KNOWN_ISSUES.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../src/pitch.js';
import { judgeSyllables, segmentSyllables } from '../src/syllables.js';
import { parseJyutping, TONE_SHAPES } from '../src/tones.js';

const RATE = 48000;
const CENTRE = 200;
const hzAt = (chao) => CENTRE * 2 ** (((chao - 3) * 2.2) / 12);

/**
 * Synthesise a phrase: one voiced stretch per syllable, each following a tone shape [a, b]
 * (Chao levels). gap: seconds of silence between syllables (a voiceless consonant), 0 = joined.
 */
function phrase(shapes, { syl = 0.28, gap = 0.07, lead = 0.2 } = {}) {
  const segs = [];
  let t = lead;
  for (const sh of shapes) {
    segs.push({ from: t, to: t + syl, sh });
    t += syl + gap;
  }
  const total = Math.round((t + lead) * RATE);
  const out = new Float32Array(total);
  let phase = 0;
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < total; i++) {
    const time = i / RATE;
    const seg = segs.find((s) => time >= s.from && time <= s.to);
    let v = 0;
    if (seg) {
      const p = (time - seg.from) / (seg.to - seg.from);
      const f = hzAt(seg.sh[0] + (seg.sh[1] - seg.sh[0]) * p);
      phase += (2 * Math.PI * f) / RATE;
      for (let h = 1; h <= 5; h++) v += Math.sin(h * phase) / h;
      v *= 0.3 * Math.min(1, (time - seg.from) / 0.02, (seg.to - time) / 0.02);
    }
    out[i] = v + 0.005 * rand();
  }
  return out;
}

const shapesOf = (jp) => parseJyutping(jp).map((s) => TONE_SHAPES[s.tone]);

test('finds each syllable when voiceless consonants leave gaps', () => {
  const a = analyse(phrase(shapesOf('si1 si2 si3')), RATE);
  const segs = segmentSyllables(a.frames, parseJyutping('si1 si2 si3'));
  assert.equal(segs.length, 3);
  assert.ok(segs.every((s) => s.i1 > s.i0));
});

test('a correct phrase is marked right on every syllable', () => {
  const jp = 'si1 si2 si4 si6';
  const out = judgeSyllables(analyse(phrase(shapesOf(jp)), RATE).frames, jp);
  assert.deepEqual(out.map((s) => s.ok), [true, true, true, true], out.map((s) => s.note).join(' | '));
});

test('a level tone said rising is caught on that syllable, with a plain note', () => {
  // sik6 said like a rising tone (low going up).
  const out = judgeSyllables(analyse(phrase([TONE_SHAPES[1], [2, 4.5], TONE_SHAPES[3]]), RATE).frames, 'si1 sik6 si3');
  assert.equal(out[0].ok, true, out[0].note);
  assert.equal(out[1].ok, false);
  assert.match(out[1].note, /sik6: you went up; it should stay low and flat/);
  assert.equal(out[2].ok, true, out[2].note);
});

test('a rising tone said flat is caught', () => {
  const out = judgeSyllables(analyse(phrase([TONE_SHAPES[3], [3, 3], TONE_SHAPES[6]]), RATE).frames, 'si3 hou2 si6');
  assert.equal(out[1].ok, false);
  assert.match(out[1].note, /hou2: it should rise/);
});

test('a syllable pitched too high for its tone is caught relative to the rest', () => {
  // ngo5 hai6 ... : 'hai6' said at tone-1 height.
  const out = judgeSyllables(analyse(phrase([TONE_SHAPES[3], [5, 5], TONE_SHAPES[3]]), RATE).frames, 'si3 sai6 si3');
  assert.equal(out[1].ok, false);
  assert.match(out[1].note, /too high/);
});

test('syllables joined without gaps are still split and judged', () => {
  const jp = 'nei5 hou2 maa3';
  const out = judgeSyllables(analyse(phrase(shapesOf(jp), { gap: 0 }), RATE).frames, jp);
  assert.equal(out.length, 3);
  assert.equal(out[2].ok, null, 'final particle is not marked');
  assert.ok(out[0].t0 < out[1].t0 && out[1].t0 < out[2].t0, 'times are in order');
});

test('silence gives "couldn\'t hear" rather than a wrong mark', () => {
  const out = judgeSyllables(analyse(new Float32Array(RATE), RATE).frames, 'nei5 hou2');
  assert.deepEqual(out.map((s) => s.ok), [null, null]);
});
