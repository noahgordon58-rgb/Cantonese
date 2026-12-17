// Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseJyutping, checkTyped, targetContour } from '../src/tones.js';
import { applyResult, applyKnown, KNOWN_JUMP, mastery, INTERVAL_DAYS } from '../src/srs.js';
import { buildModel, availableSkills, unlockedTopicIds, recordingQueue } from '../src/content.js';
import { buildSession, pickFinisher } from '../src/session.js';
import { tierBar, canNowLines, holdHighWater } from '../src/progress.js';

const syllabus = JSON.parse(readFileSync(new URL('../content/syllabus.json', import.meta.url)));
const DAY = 86400000;

test('parses Jyutping', () => {
  const s = parseJyutping('sik6 zo2 faan6 mei6 aa3？');
  assert.equal(s.length, 5);
  assert.deepEqual(s.map((x) => x.tone), [6, 2, 6, 6, 3]);
});

test('typing check: exact, tone-only and wrong', () => {
  assert.equal(checkTyped('nei5 hou2', ['nei5 hou2', 'lei5 hou2']), 'exact');
  assert.equal(checkTyped('lei5hou2', ['nei5 hou2', 'lei5 hou2']), 'exact');
  assert.equal(checkTyped('nei2 hou2', ['nei5 hou2']), 'tones');
  assert.equal(checkTyped('nei hou', ['nei5 hou2']), 'tones');
  assert.equal(checkTyped('zou2 san4', ['nei5 hou2']), 'wrong');
  assert.equal(checkTyped('', ['nei5 hou2']), 'wrong');
});

test('target contour has points for every syllable, shorter for checked syllables', () => {
  assert.equal(targetContour('si1', 10).length, 10);
  assert.equal(targetContour('sik6', 10).length, 6);
  const t1 = targetContour('si1');
  const t4 = targetContour('si4');
  assert.ok(t1[0] > t4[0]);
});

test('SRS: good moves up a stage only when due; best never drops', () => {
  const now = 1_000_000_000_000;
  let { state, best } = applyResult(null, 0, 'good', now);
  assert.equal(state.stage, 1);
  assert.equal(state.due, now + INTERVAL_DAYS[1] * DAY);
  // Early practice: no stage change.
  ({ state, best } = applyResult(state, best, 'good', now + 1000));
  assert.equal(state.stage, 1);
  ({ state, best } = applyResult(state, best, 'good', now + 2 * DAY));
  ({ state, best } = applyResult(state, best, 'good', now + 10 * DAY));
  assert.equal(state.stage, 3);
  assert.equal(best, 3);
  ({ state, best } = applyResult(state, best, 'again', now + 30 * DAY));
  assert.equal(state.stage, 1);
  assert.equal(best, 3, 'best stage must not drop after a miss');
  assert.equal(mastery(best), 3 / 5);
});

test('SRS: close moves up, more slowly (half the usual gap), and stays struggling', () => {
  const now = 1_000_000_000_000;
  const { state, best } = applyResult({ stage: 2, due: now - 1, reps: 3, lapses: 0, last: 0, introduced: true }, 2, 'close', now);
  assert.equal(state.stage, 3);
  assert.equal(state.due, now + (INTERVAL_DAYS[3] / 2) * DAY);
  assert.equal(best, 3);
  // Not due: no stage change, back within a day.
  const early = applyResult({ stage: 2, due: now + 5 * DAY, reps: 3, lapses: 0, last: 0, introduced: true }, 2, 'close', now);
  assert.equal(early.state.stage, 2);
  assert.equal(early.state.due, now + DAY);
});

test('model: her correction overrides the draft', () => {
  const model = buildModel(syllabus, [{ item_id: 't01-002', approved: true, jyutping_override: 'lei5 hou2', audio_natural: 'x.m4a' }]);
  const it = model.byId.get('t01-002');
  assert.equal(it.jyutping, 'lei5 hou2');
  assert.equal(it.draft.jyutping, 'nei5 hou2');
  assert.equal(it.approved, true);
  assert.deepEqual(availableSkills(it, {}), ['listening', 'speaking']);
  assert.deepEqual(availableSkills(it, { speaking: 1 }), ['listening', 'speaking', 'reading', 'typing']);
  assert.ok(availableSkills(it, { speaking: 1, reading: 1 }).includes('writing'));
});

test('only the first topic is open at the start, next opens after all items introduced', () => {
  const model = buildModel(syllabus);
  // The interface-words topic ('ui') is always open and sits outside the chain.
  assert.deepEqual(unlockedTopicIds(model, new Set()), ['t01', 'ui']);
  const t01 = model.topics.find((t) => t.id === 't01');
  assert.deepEqual(unlockedTopicIds(model, new Set(t01.itemIds)), ['t01', 't02', 'ui']);
  // A topic already started stays visible even when an earlier topic is still open.
  const t40 = model.topics.find((t) => t.id === 't40');
  assert.ok(unlockedTopicIds(model, new Set([t40.itemIds[0]])).includes('t40'));
  const t08 = model.topics.find((t) => t.id === 't08');
  const seen = unlockedTopicIds(model, new Set([...t01.itemIds, t08.itemIds[0]]));
  assert.deepEqual(seen, ['t01', 't02', 't08', 'ui']);
  // Only practised items count: a word seeded as already known doesn't reveal its topic.
  assert.deepEqual(unlockedTopicIds(model, new Set([...t01.itemIds, t08.itemIds[0]]), new Set(t01.itemIds)), ['t01', 't02', 'ui']);
});

test('recording queue lists topic items, dialogues, tone set and own words', () => {
  const model = buildModel(syllabus, [], [{ id: 'w-abc', english: 'water', hanzi: '水', jyutping: 'seoi2' }]);
  const q = recordingQueue(model, ['t01']);
  assert.equal(q.filter((x) => x.kind === 'item' && !x.item.own).length, 39);
  assert.equal(q.filter((x) => x.kind === 'dialogue').length, 3);
  assert.equal(q.filter((x) => x.kind === 'tones').length, 1);
  assert.equal(q[q.length - 1].item.id, 'w-abc');
});

test('first session works without any recordings: intros and speaking only', () => {
  const model = buildModel(syllabus);
  const steps = buildSession(model, new Map(), new Map(), { now: Date.now(), topicIds: ['t01'], maxNew: 5 });
  assert.equal(steps.filter((s) => s.kind === 'intro').length, 5);
  assert.ok(steps.every((s) => s.kind === 'intro' || s.skill === 'speaking'));
  // Each intro comes before its exercise.
  for (const s of steps.filter((x) => x.kind === 'exercise')) {
    const introAt = steps.findIndex((x) => x.kind === 'intro' && x.itemId === s.itemId);
    assert.ok(introAt >= 0 && introAt < steps.indexOf(s));
  }
});

test('session: own words come in as quick checks, extra skills are separate practice', () => {
  const model = buildModel(syllabus, [], [{ id: 'w-1', english: 'water', hanzi: '水', jyutping: 'seoi2' }]);
  const steps = buildSession(model, new Map(), new Map(), { now: Date.now(), topicIds: ['t01'], skills: ['speaking'], maxNew: 0 });
  assert.ok(steps.some((s) => s.itemId === 'w-1' && s.kind === 'known'));
  const typingOnly = buildSession(model, new Map(), new Map(), { now: Date.now(), topicIds: ['t01'], skills: ['typing'], maxNew: 5 });
  assert.equal(typingOnly.length, 0, 'typing practice never introduces new phrases');
});

test('session: one card per phrase, alternating hearing and saying; finisher picks strongest', () => {
  const model = buildModel(syllabus, [{ item_id: 't01-001', audio_natural: 'a.m4a', approved: true }]);
  const now = Date.now();
  const states = new Map([
    ['t01-001|speaking', { stage: 3, due: now - DAY, reps: 4, lapses: 0, introduced: true, lastResult: 'good', lastFormat: 'speaking' }],
    ['t01-001|reading', { stage: 1, due: now - DAY, reps: 1, lapses: 0, introduced: true }],
    ['t01-002|speaking', { stage: 1, due: now + 5 * DAY, reps: 1, lapses: 1, introduced: true, lastResult: 'good' }],
  ]);
  const best = new Map([['t01-001|speaking', 3], ['t01-002|speaking', 1], ['t01-001|reading', 1]]);
  const steps = buildSession(model, states, best, { now, topicIds: ['t01'], maxNew: 0 });
  const main = steps.filter((s) => s.itemId === 't01-001' && !s.extra);
  assert.equal(main.length, 1, 'one card, not one per skill');
  assert.equal(main[0].skill, 'listening', 'takes turns: said last time, heard this time');
  assert.ok(main[0].card);
  assert.ok(!steps.some((s) => s.skill === 'reading'), 'reading is not in the daily mix');
  assert.ok(steps.some((s) => s.itemId === 't01-002' && s.extra));
  const reading = buildSession(model, states, best, { now, topicIds: ['t01'], skills: ['reading'] });
  assert.ok(reading.some((s) => s.itemId === 't01-001' && s.skill === 'reading' && !s.card));
  const fin = pickFinisher(model, states, best, new Set());
  assert.equal(fin.itemId, 't01-001');
  assert.equal(fin.skill, 'listening');
});

test('session: seeded known phrases and own words get "Still know it?"; a no puts it into practice', () => {
  const model = buildModel(syllabus, [], [{ id: 'w-1', english: 'water', hanzi: '水', jyutping: 'seoi2' }]);
  const now = Date.now();
  const seed = { stage: 0, due: now - 1, reps: 0, lapses: 0, last: null, introduced: true };
  const states = new Map([
    ['t01-001|speaking', { ...seed }], // seeded before 0.5.0 (no marker)
    ['t01-002|speaking', { ...seed, known: true }],
    ['w-1|speaking', { ...seed, stage: 2, reps: 3, lastResult: 'good' }],
    ['t01-003|speaking', { ...seed, reps: 2, lastResult: 'again', practise: true, known: undefined }],
  ]);
  const steps = buildSession(model, states, new Map(), { now, topicIds: ['t01'], maxNew: 0 });
  const kinds = Object.fromEntries(steps.filter((s) => !s.extra).map((s) => [s.itemId, s.kind]));
  assert.equal(kinds['t01-001'], 'known');
  assert.equal(kinds['t01-002'], 'known');
  assert.equal(kinds['w-1'], 'known');
  assert.equal(kinds['t01-003'], 'exercise');
});

test('SRS: "Still know it?" yes passes instantly and jumps ahead', () => {
  const now = 1_000_000_000_000;
  let r = applyKnown({ stage: 0, due: now - 1, reps: 0, lapses: 0, introduced: true }, 0, now);
  assert.equal(r.state.stage, KNOWN_JUMP);
  assert.equal(r.state.due, now + INTERVAL_DAYS[KNOWN_JUMP] * DAY);
  assert.ok(r.state.known);
  r = applyKnown(r.state, r.best, r.state.due + 1);
  assert.equal(r.state.stage, KNOWN_JUMP + 1);
  const early = applyKnown(r.state, r.best, now + DAY);
  assert.equal(early.state.stage, KNOWN_JUMP + 1, 'an early yes changes nothing');
});

test('tier bar counts syllabus items only and never exceeds 100', () => {
  const unplanned = { ...syllabus, tiers: syllabus.tiers.map((t) => ({ ...t, plan_items: 0 })) };
  const model = buildModel(unplanned, [], [{ id: 'w-1', english: 'water' }]);
  const best = new Map();
  assert.deepEqual(tierBar(model, 'speaking', best), { tier: 'copper', pct: 0, raw: 0, complete: false });
  for (const i of model.items) if (i.tier === 'copper') best.set(`${i.id}|speaking`, 5);
  const bar = tierBar(model, 'speaking', best);
  assert.equal(bar.tier, 'bronze');
  assert.equal(bar.pct, 0);
  assert.equal(holdHighWater(40, 30), 40);
});

test('can-now lines describe what changed in plain English, without counts', () => {
  const model = buildModel(syllabus);
  const before = new Map();
  const after = new Map([['t01-001|speaking', 1], ['t01-005|speaking', 1]]);
  const lines = canNowLines(model, before, after, ['t01']);
  assert.match(lines[0], /^You can now say “Good morning” \(早晨\) and /);
  const none = canNowLines(model, after, after, ['t01']);
  assert.match(none[0], /working towards/);
});

import { parseWordList } from '../src/wordlist.js';

test('word list: header in any order, quoted CSV', () => {
  const rows = parseWordList('Jyutping,English,Characters,Sound-alike\nseoi2,water,水,sore\njit6 caa4,"tea, hot",熱茶,chaa');
  assert.deepEqual(rows[1], { english: 'tea, hot', soundalike: 'chaa', hanzi: '熱茶', jyutping: 'jit6 caa4' });
});

test('word list: no header, guesses columns, tabs or dashes', () => {
  const tabs = parseWordList('water\tsore\t水\tseoi2\nI / me\tor\t我\tngo5');
  assert.equal(tabs.length, 2);
  assert.deepEqual(tabs[1], { english: 'I / me', soundalike: 'or', hanzi: '我', jyutping: 'ngo5' });
  const dashes = parseWordList('我 - or - I / me\n你 - nay - you');
  assert.equal(dashes[0].hanzi, '我');
  assert.equal(dashes[0].english, 'or');
  assert.equal(dashes[0].soundalike, 'I / me');
});
