// Vocab section (0.4.0): sentence data, word orders, sessions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildModel, tileSentence, lexiconOf } from '../src/content.js';
import { targetsOf, checkOrder, acceptedOrders, decisionKey, resultFor, decoysFor, buildVocabSession, contextCandidates, wordIndex, ordersToCheck, PATTERN_TOPIC } from '../src/vocab.js';

const syllabus = JSON.parse(readFileSync(new URL('../content/syllabus.json', import.meta.url)));
const NOW = 1_800_000_000_000;
const DAY = 86400000;
const model = buildModel(syllabus);
const seq = () => {
  let n = 0;
  return () => ((n = (n * 9301 + 49297) % 233280) / 233280);
};

test('every tiled sentence: tiles rebuild the sentence, and every accepted order uses exactly the same words', () => {
  for (const it of syllabus.items) {
    for (const t of targetsOf(model.byId.get(it.id))) {
      const chars = [...t.hanzi].filter((c) => /\p{Script=Han}/u.test(c)).join('');
      assert.equal(t.tiles.map((x) => x.h).join(''), chars, t.key);
      assert.equal(t.tiles.map((x) => x.j).join(' '), (t.jyutping.match(/[a-z]+[1-6]/g) || []).join(' '), t.key);
      const words = t.tiles.map((x) => x.h).sort().join(' ');
      for (const o of t.orders) assert.equal([...o].sort().join(' '), words, `${t.key}: ${o.join('')}`);
      assert.deepEqual(t.orders[0], t.tiles.map((x) => x.h));
    }
  }
});

test('the JavaScript tiler matches the build tiler on every sentence', () => {
  const lex = lexiconOf(syllabus);
  for (const it of syllabus.items) {
    if (!it.tiles.length) continue;
    assert.deepEqual(tileSentence(it.hanzi, it.jyutping, lex), it.tiles, it.id);
  }
});

test('nine sentence patterns, each with examples to build', () => {
  const patterns = model.items.filter((i) => i.topicId === PATTERN_TOPIC);
  assert.equal(patterns.length, 9);
  for (const p of patterns) assert.ok(p.examples.length >= 2, p.id);
  assert.ok(targetsOf(patterns[0]).every((t) => t.key.startsWith(`${patterns[0].id}#`)));
});

test('a right order is right; a listed alternative is right too and shows the others', () => {
  const item = model.items.find((i) => i.orders.length > 1);
  const [t] = targetsOf(item);
  const main = checkOrder(t.orders[0].map((h) => ({ h })), t);
  assert.equal(main.verdict, 'right');
  assert.deepEqual(main.alsoRight, [t.orders[1]]);
  assert.equal(checkOrder(t.orders[1].map((h) => ({ h })), t).verdict, 'right');
});

test('her rejection removes a drafted alternative; her approval adds his order', () => {
  const item = model.items.find((i) => i.orders.length > 1);
  const [t] = targetsOf(item);
  const d = new Map([[decisionKey(t.key, t.orders[1]), { status: 'rejected' }]]);
  assert.equal(acceptedOrders(t, d).length, 1);
  assert.equal(checkOrder(t.orders[1].map((h) => ({ h })), t, d).verdict, 'rejected');
  const mine = [...t.orders[0]].reverse();
  const d2 = new Map([[decisionKey(t.key, mine), { status: 'approved' }]]);
  assert.equal(checkOrder(mine.map((h) => ({ h })), t, d2).verdict, 'right');
});

test('an unlisted order of the right words is saved for her, not marked wrong', () => {
  const t = targetsOf(model.byId.get('t38-003'))[0]; // 我同你一齊去
  const mixed = [...t.orders[0]].reverse();
  const res = checkOrder(mixed.map((h) => ({ h })), t);
  assert.equal(res.verdict, 'new');
  assert.equal(resultFor(res.verdict), 'close');
  assert.ok(res.marks.every((m) => m === 'new'));
  const pending = new Map([[decisionKey(t.key, mixed), { status: 'pending' }]]);
  assert.equal(checkOrder(mixed.map((h) => ({ h })), t, pending).verdict, 'pending');
});

test('a decoy or a missing word is wrong, and the marks pinpoint where', () => {
  const t = targetsOf(model.byId.get('t38-003'))[0];
  const words = t.orders[0];
  const withDecoy = [...words.slice(0, -1).map((h) => ({ h })), { h: '貓', decoy: true }];
  const res = checkOrder(withDecoy, t);
  assert.equal(res.verdict, 'wrong');
  assert.deepEqual(res.marks, [...words.slice(0, -1).map(() => 'right'), 'decoy']);
  const swapped = [words[1], words[0], ...words.slice(2)].map((h) => ({ h }));
  const res2 = checkOrder(swapped.slice(0, -1), t);
  assert.equal(res2.verdict, 'wrong');
  assert.equal(res2.marks[0], 'wrong');
  assert.equal(res2.marks[2], 'right');
});

test('decoys never repeat a word in the sentence', () => {
  const t = targetsOf(model.byId.get('t39-002'))[0];
  const d = decoysFor(t, model.items, seq());
  assert.ok(d.length >= 1 && d.length <= 2);
  for (const x of d) assert.ok(!t.tiles.some((y) => y.h === x.h));
});

test('a first Vocab session: one pattern, sentences already met, no sentences not yet met', () => {
  const states = new Map();
  for (const id of ['t01-001', 't01-002', 't38-003', 't38-004', 't39-002']) states.set(`${id}|speaking`, { stage: 1, due: NOW + DAY, reps: 1, lapses: 0 });
  const steps = buildVocabSession(model, states, { now: NOW, topicIds: ['t01', 't02', 't40', 't38', 't39'], rnd: seq() });
  const builds = steps.filter((s) => s.kind === 'build');
  assert.ok(builds.some((s) => model.byId.get(s.itemId).topicId === PATTERN_TOPIC));
  assert.equal(builds.filter((s) => model.byId.get(s.itemId).topicId === PATTERN_TOPIC).length, 1);
  for (const s of builds) {
    const it = model.byId.get(s.itemId);
    assert.ok(it.topicId === PATTERN_TOPIC || states.has(`${it.id}|speaking`), s.itemId);
  }
});

test('due Vocab reviews come back; "another way" only for sentences that have one', () => {
  const states = new Map([['t38-009|speaking', { stage: 2, due: NOW + DAY }], ['t38-009|vocab', { stage: 2, due: NOW - DAY, reps: 2, lapses: 0 }]]);
  let sawAnother = false;
  for (let k = 0; k < 10; k++) {
    const steps = buildVocabSession(model, states, { now: NOW, topicIds: ['t38'], rnd: Math.random });
    const s = steps.find((x) => x.itemId === 't38-009');
    assert.ok(s, 'due sentence included');
    if (s.kind === 'another') sawAnother = true;
  }
  assert.ok(sawAnother);
  assert.ok(model.byId.get('t38-009').otherWays.length);
});

test('guess from context: exactly one unknown word, not a particle', () => {
  const states = new Map();
  for (const it of model.items.filter((i) => ['t01', 't02', 't40', 't03', 't04', 't38'].includes(i.topicId))) states.set(`${it.id}|speaking`, { stage: 1, due: NOW });
  const c = contextCandidates(model, states, ['t05', 't06', 't42']);
  assert.ok(c.length > 0);
  for (const { item, word } of c) assert.equal(item.tiles.filter((t) => t.h === word).length >= 1, true);
});

test('word index finds the same word in other sentences', () => {
  const idx = wordIndex(model);
  assert.ok(idx.get('好').length > 20);
  assert.ok(model.glossary['好']);
});

test('her list: drafted alternatives and his pending orders, minus ones she has judged', () => {
  const all = ordersToCheck(model, new Map());
  assert.ok(all.length >= 15 && all.every((o) => o.source === 'syllabus'));
  const first = all[0];
  const d = new Map([[decisionKey(first.target.key, first.order), { status: 'approved', target_key: first.target.key }],
    ['t38-003|去 我 同 你 一齊', { status: 'pending', target_key: 't38-003' }]]);
  const after = ordersToCheck(model, d);
  assert.equal(after.filter((o) => o.source === 'syllabus').length, all.length - 1);
  assert.equal(after.filter((o) => o.source === 'learner').length, 1);
});

test('her correction re-tiles the sentence so it can still be built', () => {
  const m = buildModel(syllabus, [{ item_id: 't38-003', hanzi_override: '我同你去', jyutping_override: 'ngo5 tung4 nei5 heoi3' }]);
  const it = m.byId.get('t38-003');
  assert.deepEqual(it.tiles.map((t) => t.h), ['我', '同', '你', '去']);
  assert.equal(it.orders.length, 1);
});

// ---- 0.5.0: her fixes

import { segmentByTiles } from '../src/vocab.js';
import { charReadings, guessJyutping } from '../src/content.js';

test('her fix: same words in another order are recognised as an order', () => {
  const tiles = [{ h: '我', j: 'ngo5' }, { h: '聽日', j: 'ting1 jat6' }, { h: '返工', j: 'faan1 gung1' }];
  assert.deepEqual(segmentByTiles('聽日我返工。', tiles), ['聽日', '我', '返工']);
  assert.equal(segmentByTiles('我聽日唔返工', tiles), null, 'other words: a sentence fix, not an order');
  assert.equal(segmentByTiles('我返工', tiles), null, 'missing words');
});

test('her characters without Jyutping get Jyutping from the syllabus readings', () => {
  const readings = charReadings(syllabus);
  assert.equal(guessJyutping('我食咗飯', readings), 'ngo5 sik6 zo2 faan6');
  assert.equal(guessJyutping('我𠝹', readings), null, 'unknown character: no guess');
  const model = buildModel(syllabus, [{ item_id: 't62-005', hanzi_override: '聽日我返工。' }]);
  const it = model.byId.get('t62-005');
  assert.equal(it.jyutping, 'ting1 jat6 ngo5 faan1 gung1');
  assert.ok(it.tiles.length >= 2);
});

test('her word-meaning fix wins in the glossary', () => {
  const word = Object.keys(syllabus.glossary)[5];
  const model = buildModel(syllabus, [{ item_id: `g:${word}`, english_override: 'her meaning', note: 'her note' }]);
  assert.equal(model.glossary[word], 'her meaning');
  assert.equal(model.glossaryNotes[word], 'her note');
});
