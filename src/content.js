// Builds the item list the app uses from three layers:
//   1. the syllabus (content/syllabus.json, written by us, draft until she checks it)
//   2. her native layer (approvals, corrections, recordings) — her corrections always win
//   3. the learner's own words
// Pure functions, testable in Node.

import { SKILLS } from './srs.js';

export const OWN_TOPIC_ID = 'own';
// Topic kind for the words behind the app's own labels. Always open, outside the topic chain.
export const INTERFACE_KIND = 'interface';

/** Merge one syllabus item with its native layer row (may be undefined). */
export function mergeSyllabusItem(item, native) {
  const n = native || {};
  return {
    id: item.id,
    topicId: item.topic_id,
    tier: item.tier,
    order: item.order_in_topic,
    type: item.type,
    hanzi: n.hanzi_override || item.hanzi,
    jyutping: n.jyutping_override || item.jyutping,
    // Her correction replaces the casual form as well: what she says is the model.
    jyutpingCasual: n.jyutping_override ? null : item.jyutping_casual,
    english: n.english_override || item.english,
    literal: item.literal,
    usageNote: item.usage_note,
    checkWithHer: item.check_with_her,
    draft: { hanzi: item.hanzi, jyutping: item.jyutping, english: item.english },
    approved: !!n.approved,
    corrected: !!(n.hanzi_override || n.jyutping_override || n.english_override),
    nativeNote: n.note || null,
    audioNatural: n.audio_natural || null,
    audioCareful: n.audio_careful || null,
    pitchNatural: n.pitch_natural || null,
    pitchCareful: n.pitch_careful || null,
    own: false,
    retired: item.content_status === 'retired',
    podCandidate: !!item.phrase_of_day_candidate,
    uiLabel: item.ui_label || null,
    iface: false, // set by buildModel for items in the interface-words topic
    // Vocab section. If she has corrected the wording, buildModel re-tiles her version.
    focusWord: item.focus_word || null,
    tiles: n.hanzi_override || n.jyutping_override ? null : item.tiles || [],
    orders: n.hanzi_override || n.jyutping_override ? null : item.orders || [],
    examples: item.examples || [],
    otherWays: item.other_ways || [],
  };
}

export function mergeOwnItem(row, native) {
  const n = native || {};
  return {
    id: row.id,
    topicId: OWN_TOPIC_ID,
    tier: null,
    order: 0,
    type: 'word',
    hanzi: n.hanzi_override || row.hanzi || null,
    jyutping: n.jyutping_override || row.jyutping || null,
    jyutpingCasual: null,
    english: n.english_override || row.english,
    literal: null,
    usageNote: row.note || null,
    checkWithHer: null,
    draft: { hanzi: row.hanzi, jyutping: row.jyutping, english: row.english },
    approved: !!n.approved,
    corrected: !!(n.hanzi_override || n.jyutping_override || n.english_override),
    nativeNote: n.note || null,
    audioNatural: n.audio_natural || null,
    audioCareful: n.audio_careful || null,
    pitchNatural: n.pitch_natural || null,
    pitchCareful: n.pitch_careful || null,
    own: true,
    retired: !!row.retired,
    createdAt: row.created_at,
    podCandidate: false,
    uiLabel: null,
    iface: false,
  };
}

/** Build the full model: { items, byId, topics, tiers }. */
export function buildModel(syllabus, nativeRows = [], ownRows = []) {
  const nativeById = new Map(nativeRows.map((r) => [r.item_id, r]));
  const items = [];
  for (const it of syllabus.items) items.push(mergeSyllabusItem(it, nativeById.get(it.id)));
  // One of his words that is also a course phrase uses her work on the course phrase (0.6.0), so
  // she never records or checks the same thing twice.
  const bareHanzi = (t) => (t || '').replace(/[。，！？.,!?、\s]/g, '');
  const courseNative = new Map();
  for (const it of syllabus.items) {
    const n = nativeById.get(it.id);
    if (n && !it.retired && it.hanzi) courseNative.set(bareHanzi(it.hanzi), n);
  }
  for (const row of ownRows) items.push(mergeOwnItem(row, nativeById.get(row.id) || courseNative.get(bareHanzi(row.hanzi))));
  const lexicon = lexiconOf(syllabus);
  const readings = charReadings(syllabus);
  // Her version of the characters without Jyutping: read it from the syllabus's own readings,
  // so the Jyutping shown always matches her characters (0.5.0).
  for (const it of items) {
    const n = nativeById.get(it.id);
    if (!n || !n.hanzi_override || n.jyutping_override) continue;
    const guess = guessJyutping(n.hanzi_override, readings);
    if (guess) {
      it.jyutping = guess;
      it.jyutpingCasual = null;
    }
    if (!it.own) it.tiles = null; // re-tile her version below
  }
  // Pattern examples she has corrected (row id '<item id>#<example number>').
  for (const it of items) {
    if (!it.examples || !it.examples.length) continue;
    it.examples = it.examples.map((e, k) => {
      const n = nativeById.get(`${it.id}#${k}`);
      if (!n || !(n.hanzi_override || n.jyutping_override || n.english_override)) return e;
      const hanzi = n.hanzi_override || e.hanzi;
      const jp = n.jyutping_override || (n.hanzi_override ? guessJyutping(hanzi, readings) : e.jyutping) || e.jyutping;
      const tiles = n.hanzi_override || n.jyutping_override ? tileSentence(hanzi, jp, lexicon) : e.tiles;
      return { ...e, hanzi, jyutping: jp, english: n.english_override || e.english, tiles, orders: tiles.length ? [tiles.map((t) => t.h)] : [], nativeNote: n.note || null };
    }).filter((e) => e.tiles && e.tiles.length >= 2);
  }
  for (const it of items) {
    if (it.own || it.tiles) continue;
    // Corrected by her: split her version into tiles; her version is the one right order.
    const tiles = tileSentence(it.hanzi, it.jyutping, lexicon);
    it.tiles = tiles.length >= 2 && tiles.length <= 9 ? tiles : [];
    it.orders = it.tiles.length ? [it.tiles.map((t) => t.h)] : [];
  }
  const byId = new Map(items.map((i) => [i.id, i]));
  const topics = syllabus.topics.map((t) => ({
    id: t.id,
    tier: t.tier,
    title: t.title,
    order: t.order,
    status: t.status,
    kind: t.kind || null,
    canDo: t.can_do || [],
    scenario: t.scenario,
    dialogues: (t.dialogues || []).map((d) => ({ ...d, native: nativeById.get(d.id) || null })),
    toneSet: t.tone_pairs && t.tone_pairs.length ? { id: `${t.id}-tones`, pairs: t.tone_pairs, native: nativeById.get(`${t.id}-tones`) || null } : null,
    itemIds: t.item_ids,
  }));
  for (const t of topics) {
    if (t.kind !== INTERFACE_KIND) continue;
    for (const id of t.itemIds) if (byId.has(id)) byId.get(id).iface = true;
  }
  // Word meanings: her fix wins (row id 'g:<word>').
  const glossary = { ...(syllabus.glossary || {}) };
  const glossaryNotes = {};
  for (const r of nativeRows) {
    if (!r.item_id || !r.item_id.startsWith('g:')) continue;
    const w = r.item_id.slice(2);
    if (r.english_override) glossary[w] = r.english_override;
    if (r.note) glossaryNotes[w] = r.note;
  }
  return { items, byId, topics, tiers: syllabus.tiers, nativeById, glossary, glossaryNotes, lexicon };
}

/** Each character's usual reading in the syllabus: char -> Jyutping syllable. */
export function charReadings(syllabus) {
  const counts = new Map();
  for (const it of syllabus.items || []) {
    const chars = [...(it.hanzi || '')].filter((c) => HAN_RE.test(c));
    const syls = (it.jyutping || '').toLowerCase().match(/[a-z]+[1-6]/g) || [];
    if (!chars.length || chars.length !== syls.length) continue;
    chars.forEach((c, n) => {
      const m = counts.get(c) || new Map();
      m.set(syls[n], (m.get(syls[n]) || 0) + 1);
      counts.set(c, m);
    });
  }
  // Whole words too (from the sentence tiles), so a word like 聽日 keeps its own reading.
  for (const it of syllabus.items || []) {
    for (const t of it.tiles || []) {
      if ([...t.h].length < 2 || !t.j) continue;
      const m = counts.get(t.h) || new Map();
      m.set(t.j, (m.get(t.j) || 0) + 1);
      counts.set(t.h, m);
    }
  }
  const out = new Map();
  for (const [c, m] of counts) out.set(c, [...m].sort((a, b) => b[1] - a[1])[0][0]);
  return out;
}

/** Jyutping for a sentence from character readings, or null if any character is unknown. */
export function guessJyutping(hanzi, readings) {
  const chars = [...(hanzi || '')].filter((c) => HAN_RE.test(c));
  if (!chars.length) return null;
  const out = [];
  for (let i = 0; i < chars.length; ) {
    const n = [4, 3, 2, 1].find((k) => i + k <= chars.length && readings.has(chars.slice(i, i + k).join('')));
    if (!n) return null;
    out.push(readings.get(chars.slice(i, i + n).join('')));
    i += n;
  }
  return out.join(' ');
}

const HAN_RE = /\p{Script=Han}/u;

/** Every word the syllabus already splits sentences into, plus the glossary. */
export function lexiconOf(syllabus) {
  const lex = new Set(Object.keys(syllabus.glossary || {}));
  for (const it of syllabus.items || []) for (const t of it.tiles || []) lex.add(t.h);
  return lex;
}

/**
 * Split a sentence into word tiles [{ h, j }]: the fewest tiles, with an extra cost for a single
 * character the lexicon doesn't know (the same rule as tools/syllabus/vocab.py, 19 Dec 2026).
 * [] if characters and Jyutping syllables don't line up.
 */
export function tileSentence(hanzi, jp, lexicon) {
  if (!hanzi || !jp || /[\/…A-Za-z]|\.\.\./.test(hanzi)) return [];
  const chars = [...hanzi].filter((c) => HAN_RE.test(c));
  const syls = jp.toLowerCase().match(/[a-z]+[1-6]/g) || [];
  if (!chars.length || chars.length !== syls.length) return [];
  const best = new Array(chars.length + 1).fill(null);
  best[chars.length] = { cost: 0, cuts: [] };
  for (let i = chars.length - 1; i >= 0; i--) {
    for (const n of [4, 3, 2, 1]) {
      if (i + n > chars.length || !best[i + n]) continue;
      const w = chars.slice(i, i + n).join('');
      if (n > 1 && !lexicon.has(w)) continue;
      const cost = 1 + (n === 1 && !lexicon.has(w) ? 2 : 0) + best[i + n].cost;
      if (!best[i] || cost < best[i].cost) best[i] = { cost, cuts: [[i, n], ...best[i + n].cuts] };
    }
  }
  return best[0].cuts.map(([i, n]) => ({ h: chars.slice(i, i + n).join(''), j: syls.slice(i, i + n).join(' ') }));
}

/** A tile's glossary key: "word|jyutping" where that reading has its own meaning (呢|ne1), else the word. */
export function glossKey(glossary, t) {
  const k = `${t.h}|${t.j}`;
  return glossary && Object.prototype.hasOwnProperty.call(glossary, k) ? k : t.h;
}

/** Skills an item can be practised in right now, given its best stages per skill. */
export function availableSkills(item, bestBySkill = {}) {
  const out = [];
  const spoken = (bestBySkill.speaking || 0) >= 1;
  if (item.audioNatural) out.push('listening');
  out.push('speaking');
  if (item.hanzi && spoken) out.push('reading');
  if (item.jyutping && spoken) out.push('typing');
  if (item.hanzi && (bestBySkill.reading || 0) >= 1) out.push('writing');
  return out.filter((s) => SKILLS.includes(s));
}

/**
 * Topics the learner can see. Topics unlock in order: the next one opens once every
 * item in all earlier topics has been introduced. Future topics stay hidden.
 * A topic the learner has already practised in always stays visible, even if a reordered
 * syllabus puts a new topic before it (17 Dec 2026 level rework). practisedIds: items actually
 * reviewed in a session; words seeded as already known from an import don't count, so knowing
 * one word from a later topic doesn't reveal it.
 */
export function unlockedTopicIds(model, introducedIds, practisedIds = introducedIds) {
  const open = [];
  const ordered = [...model.topics].sort((a, b) => a.order - b.order);
  // The interface-words topic sits outside the chain: always open, never blocks the next topic.
  const iface = ordered.filter((t) => t.kind === INTERFACE_KIND).map((t) => t.id);
  for (const t of ordered.filter((x) => x.kind !== INTERFACE_KIND)) {
    if (t.status !== 'detailed') break; // outlines are not ready to learn
    open.push(t.id);
    const allIntroduced = t.itemIds.every((id) => introducedIds.has(id));
    if (!allIntroduced) break;
  }
  for (const t of ordered) {
    if (t.kind === INTERFACE_KIND || t.status !== 'detailed' || open.includes(t.id)) continue;
    if (t.itemIds.some((id) => practisedIds.has(id))) open.push(t.id);
  }
  return [...open, ...iface];
}

/** Topic ids in the learning chain only (no interface topic). */
export function chainTopicIds(model, topicIds) {
  return topicIds.filter((id) => {
    const t = model.topics.find((x) => x.id === id);
    return t && t.kind !== INTERFACE_KIND;
  });
}

/** Recording requests for her, in priority order: current topics first, then the learner's own words. */
export function recordingQueue(model, topicIds) {
  const out = [];
  for (const tid of topicIds) {
    const t = model.topics.find((x) => x.id === tid);
    if (!t) continue;
    for (const id of t.itemIds) {
      const it = model.byId.get(id);
      if (it && !it.retired) out.push({ kind: 'item', item: it });
    }
    for (const d of t.dialogues) out.push({ kind: 'dialogue', topic: t, dialogue: d });
    if (t.toneSet) out.push({ kind: 'tones', topic: t, toneSet: t.toneSet });
  }
  for (const it of model.items) if (it.own && !it.retired) out.push({ kind: 'item', item: it });
  return out;
}
