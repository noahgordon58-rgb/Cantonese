// 0.6.0: recording stops by itself; her side (new today, what she heard) and her checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { silenceDetector, rms } from '../src/silence.js';
import { buildModel } from '../src/content.js';

const BLOCK = 85; // ms, about one 4096-sample block at 48 kHz
function run(levels, opts) {
  const d = silenceDetector(opts);
  for (let i = 0; i < levels.length; i++) if (d.push(levels[i], BLOCK) === 'stop') return i;
  return -1;
}
const rep = (v, ms) => Array(Math.ceil(ms / BLOCK)).fill(v);

test('stops about 1.3 s after speech ends', () => {
  const levels = [...rep(0.003, 500), ...rep(0.12, 1200), ...rep(0.004, 3000)];
  const at = run(levels);
  const endOfSpeech = Math.ceil(500 / BLOCK) + Math.ceil(1200 / BLOCK);
  assert.ok(at > endOfSpeech, 'not during speech');
  const after = (at - endOfSpeech + 1) * BLOCK;
  assert.ok(after >= 1300 && after <= 1500, `stopped ${after} ms after speech`);
});

test('a short pause between words does not stop it', () => {
  const levels = [...rep(0.003, 400), ...rep(0.1, 600), ...rep(0.004, 600), ...rep(0.1, 700), ...rep(0.004, 2000)];
  const at = run(levels);
  assert.ok(at * BLOCK > 400 + 600 + 600 + 700, 'kept going through the pause');
});

test('works in a noisy room (background well above a quiet one)', () => {
  const levels = [...rep(0.03, 600), ...rep(0.25, 1500), ...rep(0.03, 3000)];
  const at = run(levels);
  assert.ok(at * BLOCK > 2100 && at * BLOCK < 3700, `stopped at ${at * BLOCK} ms`);
});

test('a single click is not speech; nothing said gives up after the no-speech time', () => {
  const levels = [...rep(0.003, 300), 0.3, ...rep(0.003, 9000)];
  const at = run(levels);
  assert.ok((at + 1) * BLOCK >= 7000 && (at + 1) * BLOCK < 7200, `gave up at ${(at + 1) * BLOCK} ms`);
  assert.equal(run(rep(0.003, 20000), { noSpeechMs: 0 }), -1);
});

test('longer silence setting for dialogues', () => {
  const levels = [...rep(0.003, 300), ...rep(0.1, 800), ...rep(0.004, 2000), ...rep(0.1, 800), ...rep(0.004, 4000)];
  const at = run(levels, { silenceMs: 3000 });
  assert.ok(at * BLOCK > 300 + 800 + 2000 + 800 + 2900, 'waited through a 2 s gap');
});

test('rms', () => {
  assert.equal(rms(new Float32Array([0.5, -0.5, 0.5, -0.5])), 0.5);
  assert.equal(rms(new Float32Array(0)), 0);
});

test('his notebook word that is also a course phrase shares her recording', () => {
  const syllabus = JSON.parse(readFileSync(new URL('../content/syllabus.json', import.meta.url)));
  const course = syllabus.items.find((i) => i.hanzi === '我愛你') || syllabus.items.find((i) => i.hanzi && !i.retired);
  const own = { id: 'w-1', hanzi: course.hanzi, jyutping: course.jyutping, english: 'x', source: 'import' };
  const model = buildModel(syllabus, [{ item_id: course.id, approved: true, audio_natural: 'a.m4a' }], [own]);
  const w = model.byId.get('w-1');
  assert.equal(w.audioNatural, 'a.m4a');
  assert.equal(w.approved, true);
});
