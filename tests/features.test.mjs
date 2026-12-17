// Tests for the 0.3.0 features: tier-up at 90%, listening formats, focus picker, auto-balance,
// phrase of the day, gradually-Cantonese labels and precise typing feedback.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildModel, unlockedTopicIds } from '../src/content.js';
import { tierBar, TIER_UP_AT } from '../src/progress.js';
import { applyResult, isStruggling } from '../src/srs.js';
import { buildSession, newBudget, NEW_CAP } from '../src/session.js';
import { tilesFor, chooseListeningFormat, tileBank, checkTiles } from '../src/formats.js';
import { diffTyped, tokeniseTyped } from '../src/tones.js';
import { labelIndex, labelText, labelForm, LABELS } from '../src/labels.js';
import { pickPhraseOfDay, timeFit, dayKey } from '../src/pod.js';

const syllabus = JSON.parse(readFileSync(new URL('../content/syllabus.json', import.meta.url)));
const DAY = 86400000;
const NOW = 1_800_000_000_000;

// ---- Tier-up at 90%

// A copy of the syllabus whose tiers have no planned size, so a bar counts written items only.
const unplanned = { ...syllabus, tiers: syllabus.tiers.map((t) => ({ ...t, plan_items: 0 })) };

test('tier moves up at about 90% of its phrases, and the bar reads full at that point', () => {
  const model = buildModel(unplanned);
  const copper = model.items.filter((i) => i.tier === 'copper' && !i.iface && !i.own);
  const best = new Map();
  const n = Math.ceil(copper.length * 0.85);
  copper.slice(0, n).forEach((i) => best.set(`${i.id}|speaking`, 5));
  let bar = tierBar(model, 'speaking', best);
  assert.equal(bar.tier, 'copper');
  assert.ok(bar.pct > 90 && bar.pct < 100, `${bar.pct}`);
  copper.slice(0, Math.ceil(copper.length * TIER_UP_AT)).forEach((i) => best.set(`${i.id}|speaking`, 5));
  bar = tierBar(model, 'speaking', best);
  assert.equal(bar.tier, 'bronze');
});

test('tier bars count against the planned tier size, so new content never lowers them', () => {
  const model = buildModel(syllabus);
  const copperPlan = syllabus.tiers.find((t) => t.id === 'copper').plan_items;
  const copper = model.items.filter((i) => i.tier === 'copper' && !i.iface && !i.own && !i.retired);
  assert.ok(copperPlan >= copper.length, 'plan covers what is written');
  const best = new Map();
  copper.forEach((i) => best.set(`${i.id}|speaking`, 5));
  const bar = tierBar(model, 'speaking', best);
  assert.equal(bar.tier, 'copper', 'cannot finish Copper before its content is written');
  assert.ok(Math.abs(bar.raw - (copper.length / copperPlan) * 100) < 1e-9, `${bar.raw}`);
  // Writing ten more Copper items leaves the bar exactly where it was.
  const extra = Array.from({ length: 10 }, (_, n) => ({ ...syllabus.items[0], id: `zz-${n}` }));
  const after = tierBar(buildModel({ ...syllabus, items: [...syllabus.items, ...extra] }), 'speaking', best);
  assert.equal(after.raw, bar.raw);
});

test('a tier once shown complete stays complete', () => {
  const model = buildModel(syllabus);
  const bar = tierBar(model, 'speaking', new Map(), { copper: 100 });
  assert.equal(bar.tier, 'bronze');
});

test('interface words are not in the tier bars', () => {
  const model = buildModel(syllabus);
  const best = new Map();
  for (const i of model.items) if (i.iface) best.set(`${i.id}|speaking`, 5);
  assert.equal(tierBar(model, 'speaking', best).pct, 0);
});

// ---- Interface topic and ids

test('interface topic: items with permanent ids, every label key backed', () => {
  const model = buildModel(syllabus);
  const ui = model.topics.find((t) => t.id === 'ui');
  assert.equal(ui.kind, 'interface');
  assert.equal(ui.itemIds[0], 'ui-001');
  assert.equal(ui.itemIds.length, 39);
  const idx = labelIndex(model);
  for (const key of Object.keys(LABELS)) assert.ok(idx.has(key), key);
  for (const t of model.topics.filter((x) => x.status === 'detailed')) assert.ok(idx.has(`topic:${t.id}`), t.id);
  assert.equal(idx.get('topic:t08').id, 't08-007', 'family topic reuses an existing item');
  assert.equal(model.byId.get('t01-001').hanzi, '早晨', 'existing ids unchanged');
});

// ---- Labels

test('labels switch with learning: English, then Jyutping, then characters', () => {
  const model = buildModel(syllabus);
  const idx = labelIndex(model);
  const item = idx.get('skill:listening');
  const best = new Map();
  assert.equal(labelText('skill:listening', null, idx, best).text, 'Listening');
  best.set(`${item.id}|speaking`, 2);
  assert.equal(labelText('skill:listening', null, idx, best).text, 'teng1');
  best.set(`${item.id}|reading`, 2);
  assert.equal(labelText('skill:listening', null, idx, best).text, '聽');
});

test('sign out switches last', () => {
  const model = buildModel(syllabus);
  const idx = labelIndex(model);
  const item = idx.get('action:signout');
  const best = new Map([[`${item.id}|speaking`, 3], [`${item.id}|reading`, 3]]);
  assert.equal(labelText('action:signout', null, idx, best).form, 'en');
  best.set(`${item.id}|speaking`, 4);
  assert.equal(labelText('action:signout', null, idx, best).form, 'jp');
  best.set(`${item.id}|reading`, 4);
  assert.equal(labelText('action:signout', null, idx, best).form, 'zh');
  assert.equal(labelForm(null, best), 'en');
});

// ---- Listening formats

test('tiles: one per syllable with characters and Jyutping', () => {
  const tiles = tilesFor({ hanzi: '食咗飯未呀？', jyutping: 'sik6 zo2 faan6 mei6 aa3' });
  assert.deepEqual(tiles.map((t) => t.hanzi), ['食', '咗', '飯', '未', '呀']);
  assert.equal(tiles[0].jp, 'sik6');
  assert.deepEqual(tilesFor({ hanzi: 'OK', jyutping: 'ou1 kei1' }), []);
});

test('tile bank has the answer plus decoys that never match it; order is checked', () => {
  const item = { hanzi: '你好', jyutping: 'nei5 hou2' };
  const others = [{ hanzi: '早晨', jyutping: 'zou2 san4' }];
  const { answer, bank } = tileBank(item, others, () => 0.3);
  assert.equal(answer.length, 2);
  assert.equal(bank.length, 3);
  assert.ok(checkTiles(answer.map((t) => t.key), answer.map((t) => t.key)).right);
  assert.ok(!checkTiles([...answer].reverse().map((t) => t.key), answer.map((t) => t.key)).right);
});

test('listening formats harden as a phrase matures', () => {
  const item = { hanzi: '你好', jyutping: 'nei5 hou2' };
  const count = (stage) => {
    const c = { choice: 0, tiles: 0, type: 0 };
    for (let n = 0; n < 200; n++) c[chooseListeningFormat(stage, item, () => n / 200)]++;
    return c;
  };
  assert.deepEqual(count(0), { choice: 200, tiles: 0, type: 0 });
  const mid = count(2);
  assert.ok(mid.tiles > mid.choice && mid.type === 0);
  const mature = count(5);
  assert.ok(mature.type > mature.tiles && mature.tiles > mature.choice && mature.choice > 0);
  // One-character words can't be tiled: middle stages mix choice and typing instead.
  const word = { hanzi: '聽', jyutping: 'teng1' };
  assert.notEqual(chooseListeningFormat(3, word, () => 0.99), 'tiles');
});

// ---- Typing feedback

test('typing feedback names the exact syllable and tone that was wrong', () => {
  const d = diffTyped('sik6 zo2 faan2 mei6 aa3', ['sik6 zo2 faan6 mei6 aa3']);
  assert.deepEqual(d.rows.map((r) => r.status), ['ok', 'ok', 'tone', 'ok', 'ok']);
  assert.equal(d.rows[2].typedTone, 2);
  const missing = diffTyped('nei5', ['nei5 hou2']);
  assert.deepEqual(missing.rows.map((r) => r.status), ['ok', 'missing']);
  const casual = diffTyped('lei5 hou2', ['nei5 hou2', 'lei5 hou2']);
  assert.deepEqual(casual.rows.map((r) => r.status), ['ok', 'ok']);
  assert.deepEqual(tokeniseTyped('nei5hou2').map((t) => t.text), ['nei5', 'hou2']);
  assert.deepEqual(diffTyped('neihou', ['nei5 hou2']).rows.map((r) => r.status), ['notone', 'notone']);
});

// ---- Struggling and focus

test('struggling: misses and tone "close" count; a right answer clears it', () => {
  let r = applyResult(null, 0, 'close', NOW);
  assert.ok(isStruggling(r.state, r.best));
  r = applyResult(r.state, r.best, 'good', NOW + DAY);
  assert.ok(!isStruggling(r.state, r.best));
  r = applyResult(r.state, r.best, 'again', NOW + 2 * DAY);
  assert.ok(isStruggling(r.state, r.best));
  assert.ok(isStruggling({ stage: 1, lapses: 0, flagged: NOW }, 1), 'flag counts');
  assert.ok(isStruggling({ stage: 1, lapses: 1 }, 3), 'old data: a miss not yet recovered');
});

function learnerAfter(model, ids, extra = {}) {
  const states = new Map();
  const best = new Map();
  for (const id of ids) {
    states.set(`${id}|speaking`, { stage: 2, due: NOW + 3 * DAY, reps: 3, lapses: 0, last: NOW - DAY, introduced: true, ...extra[id] });
    best.set(`${id}|speaking`, 2);
  }
  return { states, best };
}

test('focus Recap: only items already met, nothing new', () => {
  const model = buildModel(syllabus);
  const met = ['t01-001', 't01-002', 't01-003'];
  const { states, best } = learnerAfter(model, met);
  const steps = buildSession(model, states, best, { now: NOW, topicIds: ['t01', 'ui'], includeOwn: false, focus: 'recap' });
  assert.ok(steps.length > 0);
  assert.ok(steps.every((s) => s.kind === 'exercise' && met.includes(s.itemId)));
});

test('focus New: only new items, capped, each rechecked at the end', () => {
  const model = buildModel(syllabus);
  const { states, best } = learnerAfter(model, ['t01-001']);
  const steps = buildSession(model, states, best, { now: NOW, topicIds: ['t01', 'ui'], includeOwn: false, focus: 'new' });
  const intros = steps.filter((s) => s.kind === 'intro');
  assert.equal(intros.length, NEW_CAP);
  assert.ok(!steps.some((s) => s.itemId === 't01-001'));
  const rechecks = steps.filter((s) => s.recheck);
  assert.equal(rechecks.length, NEW_CAP);
  const firstRecheck = steps.findIndex((s) => s.recheck);
  assert.ok(steps.slice(firstRecheck).every((s) => s.recheck), 'rechecks come last');
  assert.equal(intros.filter((s) => model.byId.get(s.itemId).iface).length, 1, 'one interface word per session');
});

test('focus Struggling: only items that need work', () => {
  const model = buildModel(syllabus);
  const { states, best } = learnerAfter(model, ['t01-001', 't01-002', 't01-003'], { 't01-002': { lastResult: 'again', lapses: 1 }, 't01-003': { lastResult: 'close', closeRun: 2 } });
  const steps = buildSession(model, states, best, { now: NOW, topicIds: ['t01'], includeOwn: false, focus: 'struggling' });
  assert.deepEqual([...new Set(steps.map((s) => s.itemId))].sort(), ['t01-002', 't01-003']);
});

test('focus works inside one topic', () => {
  const model = buildModel(syllabus);
  const { states, best } = learnerAfter(model, ['t01-001', 't02-001'], { 't01-001': { lastResult: 'again' }, 't02-001': { lastResult: 'again' } });
  const steps = buildSession(model, states, best, { now: NOW, topicIds: ['t02'], includeOwn: false, focus: 'struggling' });
  assert.ok(steps.every((s) => s.itemId === 't02-001'));
});

test('auto-balance: more new on light days, fewer on heavy days, never zero', () => {
  assert.equal(newBudget(5, 0), 7);
  assert.equal(newBudget(5, 45), 1);
  assert.equal(newBudget(5, 100), 1);
  const mid = newBudget(5, 27);
  assert.ok(mid > 1 && mid < 7);
  assert.equal(newBudget(0, 0), 0);
  const model = buildModel(syllabus);
  const light = buildSession(model, new Map(), new Map(), { now: NOW, topicIds: ['t01', 'ui'], includeOwn: false, maxNew: 5, balance: true });
  assert.equal(light.filter((s) => s.kind === 'intro').length, 7);
});

test('interface words for a topic name wait until that topic is open', () => {
  const model = buildModel(syllabus);
  const open = unlockedTopicIds(model, new Set());
  const steps = buildSession(model, new Map(), new Map(), { now: NOW, topicIds: open, includeOwn: false, focus: 'new' });
  for (const s of steps.filter((x) => x.kind === 'intro')) {
    const it = model.byId.get(s.itemId);
    if (it.uiLabel && it.uiLabel.startsWith('topic:')) assert.ok(open.includes(it.uiLabel.slice(6)), it.uiLabel);
  }
});

// ---- Phrase of the day

test('phrase of the day: practised phrases only, suited to the time of day, stable for the day', () => {
  const model = buildModel(syllabus);
  const ids = ['t01-001', 't01-005', 't01-022'];
  const { states, best } = learnerAfter(model, ids);
  const morning = pickPhraseOfDay(model, best, states, [], { hour: 8, day: '2026-12-16' });
  assert.ok(ids.includes(morning));
  const evening = pickPhraseOfDay(model, best, states, [], { hour: 20, day: '2026-12-16' });
  assert.notEqual(evening, 't01-001', '"Good morning" is not picked in the evening');
  assert.equal(pickPhraseOfDay(model, best, states, [], { hour: 8, day: '2026-12-16' }), morning);
  assert.equal(pickPhraseOfDay(model, new Map(), new Map(), [], { hour: 8, day: '2026-12-16' }), null);
  // Recently used phrases make way for others.
  const next = pickPhraseOfDay(model, best, states, [{ day: '2026-12-16', item_id: morning }], { hour: 8, day: '2026-12-17' });
  assert.notEqual(next, morning);
  assert.equal(timeFit({ english: 'Good night' }, 9), 0);
  assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05');
});
