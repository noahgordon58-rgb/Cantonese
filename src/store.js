// App state: content model, learner progress, local cache and sync.
//
// Progress safety (hard requirement: progress must never reset):
//  - Every answer is written to localStorage first, then to Supabase.
//  - Anything not yet sent waits in an outbox that survives app restarts and updates.
//  - The server keeps the highest best_stage ever sent (database trigger), and every answer
//    is also kept in an append-only history table.
//  - Local data is keyed by user id and a storage version that we never reuse.

import * as api from './api.js';
import { buildModel, unlockedTopicIds, OWN_TOPIC_ID } from './content.js';
import { applyResult, applyKnown, SKILLS, VOCAB_SKILL } from './srs.js';
import { pickPhraseOfDay, dayKey } from './pod.js';
import { segmentByTiles } from './vocab.js';
import { tierBar, holdHighWater, itemsBar, TIER_ORDER } from './progress.js';

const NS = 'cz:v1';
const listeners = new Set();

export const state = {
  syllabus: null,
  user: null, // { id, email }
  member: null, // { role, display_name }
  members: [],
  model: null,
  nativeRows: [],
  ownRows: [],
  progress: new Map(), // `${id}|${skill}` -> { state, best, updatedAt }
  notes: new Map(), // itemId -> soundalike
  bars: {}, // skill -> high-water percentage shown
  pod: [], // phrase of the day rows, newest first: { learner_id, day, item_id, said_at, understood, updated_at }
  orders: new Map(), // word orders she has judged or that wait for her: decisionKey -> row (Vocab, 0.4.0)
  ordersShared: null,
  learnt: [], // phrases he learnt, with the day: { learner_id, item_id, day } (her side, 0.6.0)
  heard: [], // her verdicts on phrases she heard him use: { id, learner_id, item_id, verdict, note, at }
  herSideShared: null, // false until the 0.6.0 tables exist
  lastSync: null,
  syncError: null,
  online: navigator.onLine,
};

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit() {
  for (const fn of listeners) fn();
}

const key = (name) => `${NS}:${state.user ? state.user.id : 'anon'}:${name}`;
function load(name, fallback) {
  try {
    const raw = localStorage.getItem(key(name));
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function save(name, value) {
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
    if (state.storageError) {
      state.storageError = null;
      emit();
    }
  } catch (e) {
    console.error('Local save failed', e);
    // Shown as a banner: answers not saved on the phone are only safe once synced.
    if (!state.storageError) {
      state.storageError = e && e.name === 'QuotaExceededError' ? 'full' : 'failed';
      emit();
    }
  }
}

// ---- Boot -------------------------------------------------------------------

export async function loadSyllabus() {
  const res = await fetch('content/syllabus.json', { cache: 'no-cache' }).catch(() => fetch('content/syllabus.json'));
  state.syllabus = await res.json();
}

/** Called once signed in. Loads cached data immediately, then syncs. */
export async function startUser(session) {
  state.user = { id: session.user.id, email: session.user.email };
  // Cached first, so the app opens offline.
  state.nativeRows = load('cache:native', []);
  state.ownRows = load('cache:own', []);
  state.member = load('cache:member', null);
  state.members = load('cache:members', []);
  const cachedProgress = load('progress', {});
  state.progress = new Map(Object.entries(cachedProgress));
  state.notes = new Map(Object.entries(load('notes', {})));
  state.bars = load('bars', {});
  state.pod = load('pod', []);
  state.orders = new Map(Object.entries(load('orders', {})));
  state.learnt = load('learnt', []);
  state.heard = load('heard', []);
  rebuildModel();
  emit();
  await syncAll();
}

export function stopUser() {
  state.user = null;
  state.member = null;
  state.progress = new Map();
  state.notes = new Map();
  state.pod = [];
  state.learnt = [];
  state.heard = [];
  emit();
}

export function rebuildModel() {
  state.model = buildModel(state.syllabus, state.nativeRows, state.ownRows);
}

// ---- Sync -------------------------------------------------------------------

let syncing = null;
export function syncAll() {
  if (!syncing) syncing = doSync().finally(() => (syncing = null));
  return syncing;
}

async function doSync() {
  if (!navigator.onLine) {
    state.online = false;
    emit();
    return;
  }
  try {
    await flushOutbox();
    const [members, nativeRows, ownRows] = await Promise.all([api.fetchMembers(), api.fetchNative(), api.fetchOwnItems()]);
    state.members = members;
    state.member = members.find((m) => m.user_id === state.user.id) || null;
    await syncPhraseOfDay();
    await syncWordOrders();
    await syncHerSide();
    state.nativeRows = nativeRows;
    state.ownRows = ownRows;
    save('cache:members', members);
    save('cache:member', state.member);
    save('cache:native', nativeRows);
    save('cache:own', ownRows);
    if (state.member && state.member.role === 'learner') {
      const [rows, notes] = await Promise.all([api.fetchProgress(), api.fetchNotes()]);
      mergeServerProgress(rows);
      applyHeardChecks();
      for (const n of notes) if (n.soundalike != null && !state.notes.has(n.item_id)) state.notes.set(n.item_id, n.soundalike);
      saveNotesLocal();
      await flushOutbox();
    }
    rebuildModel();
    updateBars();
    state.lastSync = new Date();
    state.syncError = null;
    state.online = true;
  } catch (e) {
    console.error(e);
    state.syncError = e.message;
  }
  emit();
}

function mergeServerProgress(rows) {
  for (const r of rows) {
    if (r.item_id.startsWith('_bar:')) {
      const tier = r.item_id.slice(5);
      state.bars[r.skill] = state.bars[r.skill] || {};
      state.bars[r.skill][tier] = holdHighWater(state.bars[r.skill][tier], r.best_stage / 100);
      continue;
    }
    const k = `${r.item_id}|${r.skill}`;
    const local = state.progress.get(k);
    const serverTime = Date.parse(r.updated_at);
    if (!local) {
      state.progress.set(k, { state: r.state, best: r.best_stage, updatedAt: serverTime });
    } else {
      local.best = Math.max(local.best || 0, r.best_stage || 0);
      if (serverTime > (local.updatedAt || 0)) {
        local.state = r.state;
        local.updatedAt = serverTime;
      }
    }
  }
  saveProgressLocal();
  save('bars', state.bars);
}

function saveProgressLocal() {
  save('progress', Object.fromEntries(state.progress));
}
function saveNotesLocal() {
  save('notes', Object.fromEntries(state.notes));
}

function outbox() {
  const box = load('outbox', { progress: {}, log: [], notes: {} });
  box.pod = box.pod || {};
  box.orders = box.orders || {};
  box.learnt = box.learnt || {};
  box.heard = box.heard || {};
  return box;
}

async function flushOutbox() {
  const box = outbox();
  // Rows for the five original skills first. Vocab rows go separately, so if the database
  // hasn't been updated for them yet (schema.sql, 0.4.0) they wait here without holding anything up.
  const allRows = Object.values(box.progress);
  const isCore = (r) => SKILLS.includes(r.skill);
  const progressRows = allRows.filter(isCore);
  const extraRows = allRows.filter((r) => !isCore(r));
  const notes = Object.entries(box.notes).map(([item_id, v]) => ({ user_id: state.user.id, item_id, soundalike: v.soundalike, updated_at: v.updatedAt }));
  await flushPhraseOfDay(box);
  await flushWordOrders(box);
  await flushHerSide(box);
  if (extraRows.length) await flushExtraProgress(extraRows);
  if (!progressRows.length && !box.log.length && !notes.length) return;
  if (progressRows.length) await api.upsertProgress(progressRows);
  if (box.log.length) await api.insertLog(box.log);
  if (notes.length) await api.upsertNotes(notes);
  // Only clear what we just sent: new answers may have arrived meanwhile.
  const now = outbox();
  for (const r of progressRows) {
    const k = `${r.item_id}|${r.skill}`;
    if (now.progress[k] && now.progress[k].updated_at === r.updated_at) delete now.progress[k];
  }
  const sentIds = new Set(box.log.map((l) => l.id));
  now.log = now.log.filter((l) => !sentIds.has(l.id));
  for (const n of notes) if (now.notes[n.item_id] && now.notes[n.item_id].updatedAt === n.updated_at) delete now.notes[n.item_id];
  save('outbox', now);
}

export function pendingCount() {
  const b = outbox();
  return Object.keys(b.progress).length + b.log.length + Object.keys(b.notes).length + Object.keys(b.orders).length + Object.keys(b.learnt).length + Object.keys(b.heard).length;
}

async function flushExtraProgress(rows) {
  try {
    await api.upsertProgress(rows);
    const now = outbox();
    for (const r of rows) {
      const k = `${r.item_id}|${r.skill}`;
      if (now.progress[k] && now.progress[k].updated_at === r.updated_at) delete now.progress[k];
    }
    save('outbox', now);
    state.vocabShared = true;
  } catch (e) {
    state.vocabShared = false;
    console.warn('Vocab progress kept on this phone until the database is updated (schema.sql 0.4.0)', e);
  }
}

// ---- Word orders (Vocab) ------------------------------------------------------------
// Orders he builds that aren't listed wait for her; she approves or rejects them, and the
// syllabus's drafted alternatives too. Never blocks the rest of sync.

async function flushWordOrders(box) {
  const rows = Object.values(box.orders || {});
  if (!rows.length) return;
  try {
    await api.upsertWordOrders(rows, { learnerOnly: !(state.member && state.member.role === 'native') });
    const now = outbox();
    for (const r of rows) if (now.orders && now.orders[r.id] && now.orders[r.id].updated_at === r.updated_at) delete now.orders[r.id];
    save('outbox', now);
    state.ordersShared = true;
  } catch (e) {
    state.ordersShared = false;
    console.warn('Word orders kept on this phone until the word_orders table is set up', e);
  }
}

async function syncWordOrders() {
  try {
    const rows = await api.fetchWordOrders();
    for (const r of rows) {
      const mine = state.orders.get(r.id);
      if (!mine || Date.parse(r.updated_at) >= Date.parse(mine.updated_at || 0)) state.orders.set(r.id, r);
    }
    save('orders', Object.fromEntries(state.orders));
    state.ordersShared = true;
  } catch (e) {
    state.ordersShared = false;
    console.warn('Word orders not available from the server yet', e);
  }
}

function saveOrder(row) {
  row.updated_at = new Date().toISOString();
  state.orders.set(row.id, row);
  save('orders', Object.fromEntries(state.orders));
  const box = outbox();
  box.orders[row.id] = row;
  save('outbox', box);
  scheduleFlush();
}

/** He built an order nobody has judged: save it for her. */
export function proposeOrder(target, order) {
  const id = `${target.key}|${order.join(' ')}`;
  if (state.orders.has(id)) return;
  saveOrder({ id, target_key: target.key, item_id: target.itemId, order_text: order.join(' '), source: 'learner', status: 'pending' });
}

/**
 * Her fix for an order that isn't natural (0.5.0): she types how she would say it, plus an
 * optional note. If her version uses the same words, it becomes an accepted order for that
 * sentence; if it uses other words, it becomes her correction of the sentence itself (her
 * version wins everywhere). Either way he sees her version next to the rejected order.
 * Returns 'order' | 'sentence' | 'rejected'.
 */
export async function fixOrder(target, order, source, fixText, note) {
  const fix = (fixText || '').replace(/\s+/g, '');
  const cleanNote = (note || '').trim() || null;
  decideOrder(target, order, 'rejected', source, { fix_text: fix || null, note: cleanNote });
  if (!fix) return 'rejected';
  const words = segmentByTiles(fix, target.tiles);
  if (words) {
    decideOrder(target, words, 'approved', 'native', { note: cleanNote });
    return 'order';
  }
  await saveNativeRow({ ...(nativeRow(target.key) || {}), item_id: target.key, hanzi_override: fixText.trim(), jyutping_override: null, note: cleanNote || (nativeRow(target.key) || {}).note || null });
  return 'sentence';
}

/** Her judgement on an order: 'approved' or 'rejected'. */
export function decideOrder(target, order, status, source, extra = {}) {
  const id = `${target.key}|${order.join(' ')}`;
  const prev = state.orders.get(id);
  saveOrder({ ...(prev || {}), id, target_key: target.key, item_id: target.itemId, order_text: order.join(' '), source: (prev && prev.source) || source, status, decided_at: new Date().toISOString(), ...extra });
}

// ---- Phrase of the day ----------------------------------------------------------
// Never blocks the rest of sync: if the table isn't set up yet, it simply stays on this phone.

async function flushPhraseOfDay(box) {
  const rows = Object.values(box.pod || {});
  if (!rows.length) return;
  try {
    await api.upsertPhraseOfDay(rows);
    const now = outbox();
    for (const r of rows) if (now.pod[r.day] && now.pod[r.day].updated_at === r.updated_at) delete now.pod[r.day];
    save('outbox', now);
    state.podShared = true;
  } catch (e) {
    state.podShared = false;
    console.warn('Phrase of the day not shared yet (is the phrase_of_day table set up?)', e);
  }
}

async function syncPhraseOfDay() {
  try {
    const rows = await api.fetchPhraseOfDay();
    const byDay = new Map(state.pod.map((r) => [r.day, r]));
    for (const r of rows) {
      const mine = byDay.get(r.day);
      if (!mine || Date.parse(r.updated_at) > Date.parse(mine.updated_at || 0)) byDay.set(r.day, r);
    }
    state.pod = [...byDay.values()].sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 120);
    save('pod', state.pod);
    state.podShared = true;
  } catch (e) {
    state.podShared = false;
    console.warn('Phrase of the day not available from the server', e);
  }
}

function savePod(row) {
  row.updated_at = new Date().toISOString();
  state.pod = [row, ...state.pod.filter((r) => r.day !== row.day)].slice(0, 120);
  save('pod', state.pod);
  const box = outbox();
  box.pod[row.day] = row;
  save('outbox', box);
  scheduleFlush();
}

/** Today's phrase for the learner: picked once a day, then fixed so she sees the same one. */
export function phraseOfDay() {
  const day = dayKey();
  const existing = state.pod.find((r) => r.day === day && (!state.user || r.learner_id === state.user.id));
  if (existing && state.model.byId.has(existing.item_id)) return existing;
  const id = pickPhraseOfDay(state.model, bestMap(), stateMap(), state.pod, { hour: new Date().getHours(), day });
  if (!id) return null;
  const row = { learner_id: state.user.id, day, item_id: id, said_at: null, understood: null };
  savePod(row);
  return row;
}

/** The learner's latest phrase, for her side (today's, or yesterday's if today's isn't picked yet). */
export function partnersPhrase() {
  const today = dayKey();
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  return state.pod.find((r) => r.day === today) || state.pod.find((r) => r.day === yesterday) || null;
}

export function podSaid() {
  const row = phraseOfDay();
  if (!row) return;
  savePod({ ...row, said_at: new Date().toISOString() });
}

/** Did she understand? Yes counts as a real-life speaking answer; no sends it to Struggling. */
export function podUnderstood(yes) {
  const row = phraseOfDay();
  if (!row) return;
  savePod({ ...row, said_at: row.said_at || new Date().toISOString(), understood: yes });
  if (yes) recordAnswer(row.item_id, 'speaking', 'good', { source: 'phrase-of-the-day' });
  else flagStruggling(row.item_id, 'speaking', 'phrase-of-the-day');
}

// ---- Her side: what he learnt today, and what she heard him say (0.6.0) -------------------
// Like phrase of the day, this never blocks the rest of sync: until the tables exist
// (schema.sql 0.6.0) everything stays on the phone that made it and is sent later.

const LEARNT_DAYS = 14;

async function flushHerSide(box) {
  const learnt = Object.values(box.learnt || {});
  const heard = Object.values(box.heard || {});
  if (!learnt.length && !heard.length) return;
  try {
    if (learnt.length) await api.upsertLearnt(learnt);
    if (heard.length) await api.insertHeardChecks(heard);
    const now = outbox();
    for (const r of learnt) delete now.learnt[r.item_id];
    for (const r of heard) delete now.heard[r.id];
    save('outbox', now);
    state.herSideShared = true;
  } catch (e) {
    state.herSideShared = false;
    console.warn('Kept on this phone until the learnt_items and heard_checks tables are set up (schema.sql 0.6.0)', e);
  }
}

async function syncHerSide() {
  try {
    const since = dayKey(new Date(Date.now() - LEARNT_DAYS * 86400000));
    const [learnt, heard] = await Promise.all([api.fetchLearnt(since), api.fetchHeardChecks()]);
    const byItem = new Map(state.learnt.map((r) => [r.item_id, r]));
    for (const r of learnt) byItem.set(r.item_id, r);
    state.learnt = [...byItem.values()].filter((r) => r.day >= since);
    const byId = new Map(state.heard.map((r) => [r.id, r]));
    for (const r of heard) byId.set(r.id, r);
    state.heard = [...byId.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 500);
    save('learnt', state.learnt);
    save('heard', state.heard);
    state.herSideShared = true;
  } catch (e) {
    state.herSideShared = false;
    console.warn('Her side not available from the server yet', e);
  }
}

/** He has just met a phrase for the first time: note the day so she sees it under "New today". */
export function markLearnt(itemId) {
  if (!state.user || !state.member || state.member.role !== 'learner') return;
  if (state.learnt.some((r) => r.item_id === itemId)) return;
  const row = { learner_id: state.user.id, item_id: itemId, day: dayKey(), updated_at: new Date().toISOString() };
  state.learnt = [row, ...state.learnt];
  save('learnt', state.learnt);
  const box = outbox();
  box.learnt[itemId] = row;
  save('outbox', box);
  scheduleFlush();
}

/** Phrases he learnt on a day (YYYY-MM-DD), newest first, as model items. */
export function learntOn(day) {
  return state.learnt
    .filter((r) => r.day === day)
    .sort((a, b) => ((a.updated_at || '') < (b.updated_at || '') ? 1 : -1))
    .map((r) => state.model.byId.get(r.item_id))
    .filter((it) => it && !it.retired && !it.iface);
}

function learnerId() {
  const l = state.members.find((m) => m.role === 'learner');
  return l ? l.user_id : null;
}

/**
 * She heard him use a phrase for real. verdict: 'right' | 'close' | 'wrong'. Her word is final:
 * on his phone, right counts as a real-life speaking answer, close as a "close" one (comes back
 * a bit sooner), wrong puts it in Struggling without lowering anything.
 */
export function addHeardCheck(itemId, verdict, note) {
  const learner = learnerId();
  if (!learner) throw new Error('No learner account found yet');
  const now = Date.now();
  const row = {
    id: `${state.user.id.slice(0, 8)}-${now}-${Math.random().toString(36).slice(2, 8)}`,
    learner_id: learner,
    item_id: itemId,
    verdict,
    note: (note || '').trim() || null,
    created_by: state.user.id,
    at: new Date(now).toISOString(),
  };
  state.heard = [row, ...state.heard];
  save('heard', state.heard);
  const box = outbox();
  box.heard[row.id] = row;
  save('outbox', box);
  scheduleFlush();
  emit();
  return row;
}

/** Her latest verdict on a phrase, optionally only from a given day on. */
export function lastHeard(itemId, sinceDay) {
  return state.heard.find((r) => r.item_id === itemId && (!sinceDay || dayKey(new Date(r.at)) >= sinceDay)) || null;
}

/** Her verdicts from the last few days, newest first (his side). */
export function recentHeard(days = 7) {
  const since = Date.now() - days * 86400000;
  return state.heard.filter((r) => Date.parse(r.at) >= since && state.model.byId.has(r.item_id));
}

/**
 * His side: turn each of her verdicts into progress, once. The check id is kept in the
 * phrase's speaking state (which syncs) and on this phone, so neither phone applies it twice.
 */
function applyHeardChecks() {
  if (!state.member || state.member.role !== 'learner') return;
  const applied = new Set(load('heard-applied', []));
  const todo = state.heard.filter((r) => r.learner_id === state.user.id && !applied.has(r.id)).sort((a, b) => (a.at < b.at ? -1 : 1));
  if (!todo.length) return;
  const box = outbox();
  for (const c of todo) {
    applied.add(c.id);
    const k = `${c.item_id}|speaking`;
    const prev = state.progress.get(k);
    const seenIds = (prev && prev.state && prev.state.heardIds) || [];
    if (seenIds.includes(c.id) || !state.model.byId.has(c.item_id)) continue;
    const day = dayKey(new Date(c.at));
    const pod = state.pod.find((r) => r.day === day && r.item_id === c.item_id && r.learner_id === state.user.id);
    // He already marked today's phrase himself: her "right" or "close" confirms it, so it isn't
    // counted twice; her "wrong" still sends it to Struggling.
    const selfGraded = pod && pod.understood != null && c.verdict !== 'wrong';
    const now = Date.now();
    const iso = new Date(now).toISOString();
    let entry;
    if (c.verdict === 'wrong') {
      const st = prev && prev.state ? { ...prev.state } : { stage: 0, due: now, reps: 0, lapses: 0, last: null, introduced: true };
      st.flagged = now;
      entry = { state: st, best: (prev && prev.best) || 0, updatedAt: now };
    } else if (selfGraded) {
      entry = { state: { ...((prev && prev.state) || {}) }, best: (prev && prev.best) || 0, updatedAt: now };
    } else {
      const { state: st, best } = applyResult(prev && prev.state, prev && prev.best, c.verdict === 'right' ? 'good' : 'close', now);
      entry = { state: st, best: Math.max(best, (prev && prev.best) || 0), updatedAt: now };
    }
    entry.state.heardIds = [...seenIds, c.id].slice(-20);
    putProgress(box, k, c.item_id, 'speaking', entry, iso);
    logEntry(box, c.item_id, 'speaking', c.verdict === 'right' ? 'good' : c.verdict === 'close' ? 'close' : 'flag', { source: 'valerie-heard', check: c.id, note: c.note || null, counted: !selfGraded }, iso, now);
    // Today's phrase: her verdict answers "Did she understand?" if he hasn't.
    if (pod && pod.understood == null) savePod({ ...pod, said_at: pod.said_at || c.at, understood: c.verdict !== 'wrong' });
  }
  save('heard-applied', [...applied].slice(-1000));
  saveProgressLocal();
  save('outbox', box);
  scheduleFlush();
}

/** Mark an item as struggling without moving its stage (e.g. she didn't understand it). */
export function flagStruggling(itemId, skill, why) {
  const k = `${itemId}|${skill}`;
  const prev = state.progress.get(k);
  const now = Date.now();
  const st = prev && prev.state ? { ...prev.state } : { stage: 0, due: now, reps: 0, lapses: 0, last: null, introduced: true };
  st.flagged = now;
  const entry = { state: st, best: (prev && prev.best) || 0, updatedAt: now };
  state.progress.set(k, entry);
  saveProgressLocal();
  const box = outbox();
  const iso = new Date(now).toISOString();
  box.progress[k] = { user_id: state.user.id, item_id: itemId, skill, best_stage: entry.best, state: st, updated_at: iso };
  box.log.push({ id: `${state.user.id.slice(0, 8)}-${now}-${Math.random().toString(36).slice(2, 8)}`, user_id: state.user.id, item_id: itemId, skill, result: 'flag', tone_score: null, detail: { why }, at: iso });
  save('outbox', box);
  scheduleFlush();
}

let flushTimer = null;
function scheduleFlush() {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    if (navigator.onLine) flushOutbox().then(() => emit()).catch((e) => console.warn('Will retry sync', e));
  }, 1500);
}

window.addEventListener('online', () => {
  state.online = true;
  syncAll();
});
window.addEventListener('offline', () => {
  state.online = false;
  emit();
});

// ---- Learner actions ----------------------------------------------------------

export function bestMap() {
  const m = new Map();
  for (const [k, v] of state.progress) m.set(k, v.best || 0);
  return m;
}
export function stateMap() {
  const m = new Map();
  for (const [k, v] of state.progress) if (v.state) m.set(k, v.state);
  return m;
}

/** Keep a record of an answer in the history without changing any progress (e.g. a context guess). */
export function logOnly(itemId, skill, result, detail = {}) {
  const now = Date.now();
  const box = outbox();
  box.log.push({ id: `${state.user.id.slice(0, 8)}-${now}-${Math.random().toString(36).slice(2, 8)}`, user_id: state.user.id, item_id: itemId, skill, result, tone_score: null, detail, at: new Date(now).toISOString() });
  save('outbox', box);
  scheduleFlush();
}

function putProgress(box, k, itemId, skill, entry, iso) {
  state.progress.set(k, entry);
  box.progress[k] = { user_id: state.user.id, item_id: itemId, skill, best_stage: entry.best, state: entry.state, updated_at: iso };
}
function logEntry(box, itemId, skill, result, detail, iso, now) {
  box.log.push({
    id: `${state.user.id.slice(0, 8)}-${now}-${Math.random().toString(36).slice(2, 8)}`,
    user_id: state.user.id,
    item_id: itemId,
    skill,
    result,
    tone_score: Number.isFinite(detail.toneDistance) ? detail.toneDistance : null,
    detail,
    at: iso,
  });
}

/**
 * Record one answer on a phrase's daily card (0.5.0). format: 'listening' | 'speaking'.
 * The card's schedule is the phrase's speaking state, whichever way it was reviewed. The bar for
 * the skill actually used rises to the card's stage on a right answer; the other skill's bar is
 * left alone, so each bar only reflects that skill being practised.
 */
export function recordCardAnswer(itemId, format, result, detail = {}) {
  const now = Date.now();
  const iso = new Date(now).toISOString();
  const box = outbox();
  const sk = `${itemId}|speaking`;
  const prev = state.progress.get(sk) || state.progress.get(`${itemId}|listening`);
  const { state: card } = applyResult(prev && prev.state, 0, result, now);
  card.lastFormat = format;
  const right = result !== 'again';
  const sPrev = state.progress.get(sk);
  const sBest = (sPrev && sPrev.best) || 0;
  putProgress(box, sk, itemId, 'speaking', { state: card, best: format === 'speaking' && right ? Math.max(sBest, card.stage) : sBest, updatedAt: now }, iso);
  if (format === 'listening') {
    const lk = `${itemId}|listening`;
    const lPrev = state.progress.get(lk);
    const lBest = (lPrev && lPrev.best) || 0;
    // A copy of the card, so the listening formats (choice, tiles, typing) follow its stage.
    putProgress(box, lk, itemId, 'listening', { state: { ...card }, best: right ? Math.max(lBest, card.stage) : lBest, updatedAt: now }, iso);
  }
  logEntry(box, itemId, format, result, { ...detail, card: true }, iso, now);
  saveProgressLocal();
  save('outbox', box);
  scheduleFlush();
}

/**
 * "Still know it?" for a word he already knew. yes: passes the review straight away.
 * no: the word goes into normal practice from now on (and comes back soon).
 */
export function recordKnown(itemId, yes) {
  const now = Date.now();
  const iso = new Date(now).toISOString();
  const box = outbox();
  const sk = `${itemId}|speaking`;
  const prev = state.progress.get(sk);
  let entry;
  if (yes) {
    const { state: st, best } = applyKnown(prev && prev.state, prev && prev.best, now);
    entry = { state: st, best: Math.max(best, (prev && prev.best) || 0), updatedAt: now };
  } else {
    const { state: st } = applyResult(prev && prev.state, 0, 'again', now);
    st.practise = true;
    delete st.known;
    entry = { state: st, best: (prev && prev.best) || 0, updatedAt: now };
  }
  putProgress(box, sk, itemId, 'speaking', entry, iso);
  logEntry(box, itemId, 'speaking', yes ? 'known' : 'not-known', { check: 'still-know-it' }, iso, now);
  saveProgressLocal();
  save('outbox', box);
  scheduleFlush();
}

/** An answer that isn't graded (e.g. the tone check couldn't hear): history only, progress unchanged. */
export function logUngraded(itemId, skill, detail = {}) {
  logOnly(itemId, skill, 'ungraded', detail);
}

/** Record one answer. result: 'good' | 'close' | 'again'. */
export function recordAnswer(itemId, skill, result, detail = {}) {
  const k = `${itemId}|${skill}`;
  const prev = state.progress.get(k);
  const now = Date.now();
  const { state: next, best } = applyResult(prev && prev.state, prev && prev.best, result, now);
  const entry = { state: next, best: Math.max(best, (prev && prev.best) || 0), updatedAt: now };
  state.progress.set(k, entry);
  saveProgressLocal();

  const box = outbox();
  const iso = new Date(now).toISOString();
  box.progress[k] = { user_id: state.user.id, item_id: itemId, skill, best_stage: entry.best, state: next, updated_at: iso };
  box.log.push({
    id: `${state.user.id.slice(0, 8)}-${now}-${Math.random().toString(36).slice(2, 8)}`,
    user_id: state.user.id,
    item_id: itemId,
    skill,
    result,
    tone_score: Number.isFinite(detail.toneDistance) ? detail.toneDistance : null,
    detail,
    at: iso,
  });
  save('outbox', box);
  scheduleFlush();
  return entry;
}

/** Mark known words as introduced, spread over the coming days so they don't all fall due at once. */
export function seedKnownItems(ids, perDay = 25) {
  const now = Date.now();
  const box = outbox();
  ids.forEach((id, n) => {
    const k = `${id}|speaking`;
    if (state.progress.has(k)) return;
    const due = now + Math.floor(n / perDay) * 86400000;
    // known: reviewed with a quick "Still know it?" rather than as a lesson (0.5.0).
    const st = { stage: 0, due, reps: 0, lapses: 0, last: null, introduced: true, known: true };
    state.progress.set(k, { state: st, best: 0, updatedAt: now });
    box.progress[k] = { user_id: state.user.id, item_id: id, skill: 'speaking', best_stage: 0, state: st, updated_at: new Date(now).toISOString() };
  });
  saveProgressLocal();
  save('outbox', box);
  scheduleFlush();
}

export function setSoundalike(itemId, text) {
  const v = (text || '').trim();
  if ((state.notes.get(itemId) || '') === v) return;
  state.notes.set(itemId, v);
  saveNotesLocal();
  const box = outbox();
  box.notes[itemId] = { soundalike: v, updatedAt: new Date().toISOString() };
  save('outbox', box);
  scheduleFlush();
}

/** Introduced item ids (any skill has a state). */
export function introducedIds() {
  const s = new Set();
  for (const k of state.progress.keys()) {
    const [id, skill] = k.split('|');
    // Practising a pattern in Vocab doesn't count: topics open in order through Daily 15.
    if (SKILLS.includes(skill)) s.add(id);
  }
  return s;
}

/** Item ids reviewed at least once in a session (seeded known words alone don't count). */
export function practisedIds() {
  const s = new Set();
  for (const [k, v] of state.progress) {
    const [id, skill] = k.split('|');
    if (SKILLS.includes(skill) && ((v.best || 0) > 0 || (v.state && v.state.reps > 0))) s.add(id);
  }
  return s;
}

export function openTopicIds() {
  return unlockedTopicIds(state.model, introducedIds(), practisedIds());
}

/** Tier bar per skill, held at its high-water mark so the shown % never drops. */
export function skillBars() {
  const best = bestMap();
  const out = {};
  for (const skill of [...SKILLS, VOCAB_SKILL]) {
    const bar = tierBar(state.model, skill, best, state.bars[skill] || {});
    const k = `${bar.tier}`;
    const stored = state.bars[skill] && state.bars[skill][k];
    out[skill] = { ...bar, pct: holdHighWater(stored, bar.pct) };
  }
  return out;
}

function updateBars() {
  if (!state.user || !state.model || !state.member || state.member.role !== 'learner') return;
  const bars = skillBars();
  const box = outbox();
  let changed = false;
  for (const [skill, bar] of Object.entries(bars)) {
    state.bars[skill] = state.bars[skill] || {};
    // Tiers already passed are stored as complete, so they can never be taken away.
    const passed = bar.complete ? TIER_ORDER : TIER_ORDER.slice(0, TIER_ORDER.indexOf(bar.tier));
    const marks = [...passed.map((t) => [t, 100]), [bar.tier, bar.pct]];
    for (const [tier, pct] of marks) {
      if ((state.bars[skill][tier] || 0) >= pct) continue;
      state.bars[skill][tier] = pct;
      changed = true;
      box.progress[`_bar:${tier}|${skill}`] = {
        user_id: state.user.id,
        item_id: `_bar:${tier}`,
        skill,
        best_stage: Math.floor(pct * 100),
        state: {},
        updated_at: new Date().toISOString(),
      };
    }
  }
  if (changed) {
    save('bars', state.bars);
    save('outbox', box);
    scheduleFlush();
  }
}
export { updateBars };

export function ownWordsBar() {
  const own = state.model.items.filter((i) => i.own && !i.retired);
  return itemsBar(own, bestMap());
}

export function topicBar(topicId) {
  const items = topicId === OWN_TOPIC_ID ? state.model.items.filter((i) => i.own) : state.model.items.filter((i) => i.topicId === topicId);
  return itemsBar(items, bestMap());
}

/** Full export of this learner's data, for a manual backup. */
export async function exportAll() {
  let log = [];
  try {
    log = await api.fetchLog();
  } catch {
    /* offline: export without history */
  }
  return {
    exported_at: new Date().toISOString(),
    user: state.user.email,
    progress: Object.fromEntries(state.progress),
    notes: Object.fromEntries(state.notes),
    own_words: state.ownRows,
    bars: state.bars,
    phrase_of_day: state.pod,
    history: log,
  };
}

// ---- Own words ----------------------------------------------------------------

export async function addOwnWords(rows) {
  const saved = await api.insertOwnItems(rows);
  const byId = new Map(state.ownRows.map((r) => [r.id, r]));
  for (const r of saved) byId.set(r.id, r);
  state.ownRows = [...byId.values()];
  save('cache:own', state.ownRows);
  rebuildModel();
  emit();
  return saved;
}

export async function editOwnWord(id, patch) {
  const row = await api.updateOwnItem(id, patch);
  state.ownRows = state.ownRows.map((r) => (r.id === id ? row : r));
  save('cache:own', state.ownRows);
  rebuildModel();
  emit();
}

// ---- Native-speaker actions -----------------------------------------------------

export async function saveNativeRow(row) {
  const saved = await api.saveNative({ ...row, updated_by: state.user.id, updated_at: new Date().toISOString() });
  state.nativeRows = [...state.nativeRows.filter((r) => r.item_id !== saved.item_id), saved];
  save('cache:native', state.nativeRows);
  rebuildModel();
  emit();
  return saved;
}

export function nativeRow(itemId) {
  return state.nativeRows.find((r) => r.item_id === itemId) || null;
}

// ---- Voice baselines (for tone comparison) ---------------------------------------

export function baseline(who) {
  const list = load(`baseline:${who}`, []);
  return list.length ? { median: medianOf(list), count: list.length } : { median: 0, count: 0 };
}
export function addBaseline(who, medianHz) {
  if (!medianHz) return;
  const list = load(`baseline:${who}`, []);
  list.push(medianHz);
  save(`baseline:${who}`, list.slice(-40));
}
function medianOf(a) {
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
