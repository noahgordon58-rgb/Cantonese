// Pitch tracking tests on synthetic voices. These prove the maths works on clean,
// voice-like signals. They do NOT prove it works on real recordings: see TESTING.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, toSemitones, compareContours, median } from '../src/pitch.js';
import { targetContour } from '../src/tones.js';

const RATE = 48000;

/** Voice-like signal: harmonics of a gliding fundamental, with silence either side and a little noise. */
function synthVoice(f0Path, seconds = 0.6, { noise = 0.01, lead = 0.2 } = {}) {
  const total = Math.round((seconds + lead * 2) * RATE);
  const out = new Float32Array(total);
  let phase = 0;
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < total; i++) {
    const t = i / RATE - lead;
    let s = 0;
    if (t >= 0 && t <= seconds) {
      const f = f0Path(t / seconds);
      phase += (2 * Math.PI * f) / RATE;
      for (let h = 1; h <= 5; h++) s += Math.sin(h * phase) / h;
      s *= 0.3 * Math.min(1, t / 0.03, (seconds - t) / 0.03);
    }
    out[i] = s + noise * rand();
  }
  return out;
}

test('detects a steady 200 Hz pitch within 2%', () => {
  const a = analyse(synthVoice(() => 200), RATE);
  assert.ok(a.hz.length > 30);
  assert.ok(Math.abs(a.medianHz - 200) / 200 < 0.02, `median ${a.medianHz}`);
});

test('detects a low male-range 100 Hz pitch', () => {
  const a = analyse(synthVoice(() => 100), RATE);
  assert.ok(Math.abs(a.medianHz - 100) / 100 < 0.03, `median ${a.medianHz}`);
});

test('silence gives no voiced frames', () => {
  const a = analyse(new Float32Array(RATE), RATE);
  assert.equal(a.hz.length, 0);
});

// Rising tone (tone 2 shape) and falling tone (tone 4 shape) at two voice heights.
const rise = (base) => (x) => base * Math.pow(2, (x * 5) / 12);
const fall = (base) => (x) => base * Math.pow(2, (2 - x * 4) / 12);

test('same tone shape matches across a female and a male voice', () => {
  const her = analyse(synthVoice(rise(220)), RATE);
  const him = analyse(synthVoice(rise(110)), RATE);
  const r = compareContours(toSemitones(him.hz, median(him.hz)), toSemitones(her.hz, median(her.hz)));
  assert.equal(r.verdict, 'perfect', `distance ${r.distance}`);
});

test('opposite tone shapes do not match', () => {
  const her = analyse(synthVoice(rise(220)), RATE);
  const him = analyse(synthVoice(fall(110)), RATE);
  const r = compareContours(toSemitones(him.hz, median(him.hz)), toSemitones(her.hz, median(her.hz)));
  assert.notEqual(r.verdict, 'perfect', `distance ${r.distance}`);
});

test('a rising attempt matches the textbook tone 2 target; a falling one does not', () => {
  const target = targetContour('si2');
  const good = analyse(synthVoice(rise(110)), RATE);
  const bad = analyse(synthVoice(fall(110)), RATE);
  const rg = compareContours(toSemitones(good.hz, median(good.hz)), target, { shapeOnly: true });
  const rb = compareContours(toSemitones(bad.hz, median(bad.hz)), target, { shapeOnly: true });
  assert.ok(rg.distance < rb.distance, `${rg.distance} vs ${rb.distance}`);
  assert.equal(rg.verdict, 'perfect');
  assert.equal(rb.verdict, 'off');
});

test('too little voice is reported as unclear', () => {
  const r = compareContours([1, 2], [1, 2, 3]);
  assert.equal(r.verdict, 'unclear');
});

test('analysis of 2 s of audio is fast enough for a phone', () => {
  const sig = synthVoice(rise(150), 2);
  const t0 = performance.now();
  analyse(sig, RATE);
  const ms = performance.now() - t0;
  assert.ok(ms < 1500, `${ms} ms`);
});
