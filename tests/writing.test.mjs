// Writing practice (0.8.0): one word per card, stroke order checked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { writingWords, pickWord, orderSlip, strokeDistance, gradeWriting } from '../src/writing.js';
import { tileSentence, lexiconOf } from '../src/content.js';

const syllabus = JSON.parse(readFileSync(new URL('../content/syllabus.json', import.meta.url)));
const lex = lexiconOf(syllabus);
const byId = new Map(syllabus.items.map((i) => [i.id, i]));
const stroke = (ch) => JSON.parse(readFileSync(new URL(`../vendor/hanzi/${ch}.json`, import.meta.url)));

test('a sentence is written one word at a time, particles left out', () => {
  const words = writingWords(byId.get('t01-005'), lex); // 食咗飯未呀？
  assert.deepEqual(words.map((w) => w.h), ['食', '咗', '飯', '未']);
  assert.equal(pickWord(words, 0).word.h, '食');
  assert.equal(pickWord(words, 5).word.h, '咗');
});

test('呢 meaning "this" is a word to write; 呢 the particle is not', () => {
  assert.ok(writingWords(byId.get('t39-004'), lex).some((w) => w.h === '呢')); // 呢本書好好睇
  assert.ok(!writingWords(byId.get('t01-019'), lex).some((w) => w.h === '呢')); // 你呢？
});

test('"A / B" items give each word separately', () => {
  const words = writingWords(byId.get('t08-001'), lex); // 爸爸 / 媽媽
  assert.deepEqual(words.map((w) => w.h), ['爸爸', '媽媽']);
});

test('own words without tiles are split, never one long box', () => {
  const words = writingWords({ hanzi: '我哋結婚之後就係老婆同埋老公喇', jyutping: 'ngo5 dei6 git3 fan1 zi1 hau6 zau6 hai6 lou5 po4 tung4 maai4 lou5 gung1 laa3' }, lex);
  assert.ok(words.length > 3);
  assert.ok(words.every((w) => [...w.h].length <= 4));
});

test('every character the app teaches has stroke data', () => {
  const han = /\p{Script=Han}/u;
  const chars = new Set();
  for (const it of syllabus.items) for (const c of it.hanzi || '') if (han.test(c)) chars.add(c);
  const missing = [...chars].filter((c) => !existsSync(new URL(`../vendor/hanzi/${c}.json`, import.meta.url)));
  assert.deepEqual(missing, []);
});

test('a stroke drawn early is caught as wrong order', () => {
  const d = stroke('十'); // stroke 1 is 一, stroke 2 is 丨
  // Drawing the vertical first, when the horizontal is due:
  assert.deepEqual(orderSlip(d.medians[1], d.medians, 0), { kind: 'later', stroke: 1 });
  // Drawing the horizontal when it is due is not an order slip:
  assert.equal(orderSlip(d.medians[0], d.medians, 0), null);
  // A scribble far from every stroke is just a miss:
  assert.equal(orderSlip([[0, 0], [30, 20]], d.medians, 0), null);
});

test('stroke distance ignores direction', () => {
  const m = [[0, 0], [100, 0]];
  assert.ok(strokeDistance([[100, 0], [0, 0]], m) < 1);
});

test('order mistakes cap the grade', () => {
  assert.equal(gradeWriting({ strokes: 10 }), 'good');
  assert.equal(gradeWriting({ strokes: 10, orderSlips: 1 }), 'close');
  assert.equal(gradeWriting({ strokes: 10, orderSlips: 2 }), 'again');
  assert.equal(gradeWriting({ strokes: 10, shown: true }), 'again');
  assert.equal(gradeWriting({ strokes: 10, misses: 5 }), 'again');
});

test('word splits: fewest words, no orphan characters', () => {
  const tiles = (zh, jp) => tileSentence(zh, jp, lex).map((t) => t.h);
  assert.deepEqual(tiles('等咗一個鐘頭', 'dang2 zo2 jat1 go3 zung1 tau4'), ['等', '咗', '一', '個', '鐘頭']);
  assert.deepEqual(tiles('我今日唔得閒', 'ngo5 gam1 jat6 m4 dak1 haan4'), ['我', '今日', '唔', '得閒']);
  assert.deepEqual(tiles('一齊去啦', 'jat1 cai4 heoi3 laa1'), ['一齊', '去', '啦']);
  assert.deepEqual(tiles('我諗吓', 'ngo5 nam2 haa5'), ['我', '諗', '吓']);
});

test('a reading with its own meaning has its own glossary entry', () => {
  assert.equal(syllabus.glossary['呢'], 'this');
  assert.match(syllabus.glossary['呢|ne1'], /what about/);
  assert.match(syllabus.glossary['行|hong4'], /line of work/);
});

import { markCharacter, gradeMarks } from '../src/writing.js';

test('free writing: right order is marked right', () => {
  const d = stroke('早');
  const m = markCharacter(d.medians, d.medians);
  assert.equal(m.orderSlips, 0);
  assert.deepEqual(m.missing, []);
  assert.equal(gradeMarks([m]), 'good');
});

test('free writing: a stroke drawn first that belongs last is marked out of order', () => {
  const d = stroke('早');
  const last = d.medians.length - 1;
  const drawn = [d.medians[last], ...d.medians.slice(0, last)];
  const m = markCharacter(drawn, d.medians);
  assert.equal(m.orderSlips, 1);
  assert.equal(m.strokes[0].stroke, last);
  assert.equal(m.strokes[0].order, 'early');
  assert.equal(gradeMarks([m]), 'close');
});

test('free writing: missing strokes and peeking are graded again', () => {
  const d = stroke('早');
  const m = markCharacter(d.medians.slice(0, 2), d.medians);
  assert.ok(m.missing.length >= 3);
  assert.equal(gradeMarks([m]), 'again');
  assert.equal(gradeMarks([markCharacter(d.medians, d.medians)], { peeked: true }), 'again');
});

test('free writing: a stroke drawn backwards is noticed', () => {
  const d = stroke('十');
  const m = markCharacter([[...d.medians[0]].reverse(), d.medians[1]], d.medians);
  assert.equal(m.backwards, 1);
  assert.equal(m.orderSlips, 0);
});

import { readingFormat, meaningChoices } from '../src/writing.js';

test('reading takes turns: multiple choice, then read aloud', () => {
  assert.equal(readingFormat(0), 'choice');
  assert.equal(readingFormat(1), 'aloud');
  assert.equal(readingFormat(2), 'choice');
});

test('meaning choices are distinct, never the answer, met words first', () => {
  const got = meaningChoices('eat', ['eat', 'drink', 'drink', 'Eat '], ['go', 'come', 'sleep']);
  assert.equal(got.length, 3);
  assert.ok(got.includes('drink'));
  assert.ok(!got.some((x) => x.trim().toLowerCase() === 'eat'));
  assert.equal(new Set(got).size, 3);
});
