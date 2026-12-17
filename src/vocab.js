// The Vocab section (0.4.0): build the sentence, sentence patterns, say it another way,
// same word in a new sentence, and guess a word from context. Pure functions, testable in Node.
//
// A "target" is one sentence to build: an item's own sentence, or one example of a pattern item.
// Its key is the item id, or `${itemId}#${n}` for pattern example n. Spaced repetition is kept per
// item under the 'vocab' skill, so a pattern is learnt by building different sentences with it.
//
// Accepted word orders: the syllabus gives the main order plus drafted alternatives. Valerie
// confirms or rejects each one on her side. An order the learner builds that isn't listed is
// saved for her to judge and is never marked wrong; once she approves it, it counts as right.

import { SKILLS, VOCAB_SKILL } from './srs.js';

export const PATTERN_TOPIC = 't62';
const PARTICLES = new Set(['呀', '啦', '喇', '㗎', '囉', '喎', '咋', '啫', '啩', '吖', '嘛', '嗎', '咩', '嘅', '吓']);
export const SESSION_MAX = 18;
const NEW_PER_SESSION = 5;

export const orderKey = (order) => order.join(' ');
export const decisionKey = (targetKey, order) => `${targetKey}|${orderKey(order)}`;

/** Sentences an item offers for building: its own, or its pattern examples. */
export function targetsOf(item) {
  if (!item) return [];
  if (item.examples && item.examples.length) {
    return item.examples.map((e, n) => ({ key: `${item.id}#${n}`, itemId: item.id, hanzi: e.hanzi, jyutping: e.jyutping, english: e.english, tiles: e.tiles, orders: e.orders }));
  }
  if (!item.tiles || item.tiles.length < 2) return [];
  return [{ key: item.id, itemId: item.id, hanzi: item.hanzi, jyutping: item.jyutping, english: item.english, tiles: item.tiles, orders: item.orders }];
}

/**
 * Orders that count as right for a target, given her decisions.
 * decisions: Map decisionKey -> { status: 'approved' | 'rejected' | 'pending' | 'draft', source }.
 * The main order is always right unless she rejects it (she can't: she corrects the wording instead).
 * Syllabus alternatives count until she rejects them. Learner orders count once she approves them.
 */
export function acceptedOrders(target, decisions = new Map()) {
  const out = [];
  const seen = new Set();
  const push = (o) => {
    const k = orderKey(o);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(o);
    }
  };
  (target.orders || []).forEach((o, n) => {
    const d = decisions.get(decisionKey(target.key, o));
    if (n === 0 || !d || d.status !== 'rejected') push(o);
  });
  for (const [k, d] of decisions) {
    if (d.status === 'approved' && k.startsWith(`${target.key}|`)) push(k.slice(target.key.length + 1).split(' '));
  }
  return out;
}

/**
 * Mark an arranged answer.
 * chosen: array of { h, decoy } in the order placed.
 * Returns { verdict, marks, nearest, alsoRight }:
 *   verdict 'right'    a known right order
 *           'new'      all the right words, in an order nobody has judged yet: saved for her
 *           'pending'  an order already waiting for her
 *           'rejected' an order she has said doesn't work
 *           'wrong'    a decoy used, or words missing
 *   marks: per placed tile, 'right' | 'wrong' | 'decoy', against the nearest right order.
 */
export function checkOrder(chosen, target, decisions = new Map()) {
  const accepted = acceptedOrders(target, decisions);
  const words = chosen.map((c) => c.h);
  const key = orderKey(words);
  const hit = accepted.find((o) => orderKey(o) === key);
  const nearest = hit || nearestOrder(words, accepted);
  const marks = chosen.map((c, n) => (c.decoy ? 'decoy' : nearest[n] === c.h ? 'right' : 'wrong'));
  const alsoRight = accepted.filter((o) => orderKey(o) !== key);
  if (hit) return { verdict: 'right', marks, nearest, alsoRight };
  const sameWords = !chosen.some((c) => c.decoy) && sortedKey(words) === sortedKey(target.tiles.map((t) => t.h));
  if (sameWords) {
    const d = decisions.get(decisionKey(target.key, words));
    const verdict = d && d.status === 'rejected' ? 'rejected' : d && d.status === 'pending' ? 'pending' : 'new';
    return { verdict, marks: verdict === 'rejected' ? marks : chosen.map(() => 'new'), nearest, alsoRight: accepted };
  }
  return { verdict: 'wrong', marks, nearest, alsoRight: accepted };
}

const sortedKey = (words) => [...words].sort().join(' ');

function nearestOrder(words, orders) {
  let best = orders[0];
  let bestScore = -1;
  for (const o of orders) {
    const score = o.reduce((s, w, n) => s + (words[n] === w ? 1 : 0), 0);
    if (score > bestScore) {
      best = o;
      bestScore = score;
    }
  }
  return best;
}

/** Result for spaced repetition: right = good; a new or pending order = close (not wrong); else again. */
export function resultFor(verdict) {
  if (verdict === 'right') return 'good';
  if (verdict === 'new' || verdict === 'pending') return 'close';
  return 'again';
}

/** One or two decoy tiles from other sentences that aren't in this one. */
export function decoysFor(target, pool, rnd = Math.random) {
  const inThis = new Set(target.tiles.map((t) => t.h));
  const cands = [];
  const seen = new Set();
  for (const item of pool) {
    for (const t of item.tiles || []) {
      if (inThis.has(t.h) || seen.has(t.h) || PARTICLES.has(t.h)) continue;
      seen.add(t.h);
      cands.push(t);
    }
  }
  return shuffle(cands, rnd).slice(0, target.tiles.length >= 5 ? 2 : 1);
}

/** word -> items whose tiles contain it (for tap-a-word and "same word, new sentence"). */
export function wordIndex(model) {
  const m = new Map();
  for (const it of model.items) {
    if (it.retired || it.iface || it.own) continue;
    for (const t of it.tiles || []) {
      if (!m.has(t.h)) m.set(t.h, []);
      const list = m.get(t.h);
      if (!list.includes(it)) list.push(it);
    }
  }
  return m;
}

/** Items met in any of the five main skills. */
export function mainIntroduced(states) {
  const s = new Set();
  for (const k of states.keys()) {
    const [id, skill] = k.split('|');
    if (SKILLS.includes(skill)) s.add(id);
  }
  return s;
}

/** Words the learner has met: every tile of every item met in a main skill or in Vocab. */
export function knownWords(model, states) {
  const met = new Set([...states.keys()].map((k) => k.split('|')[0]));
  const words = new Set();
  for (const id of met) {
    const it = model.byId.get(id);
    if (!it) continue;
    for (const t of it.tiles || []) words.add(t.h);
    for (const e of it.examples || []) for (const t of e.tiles || []) words.add(t.h);
  }
  return words;
}

/**
 * Sentences for "guess the word from context": not met yet, every word known except one,
 * and that one isn't a particle. Returns [{ item, word }].
 */
export function contextCandidates(model, states, topicIds) {
  const known = knownWords(model, states);
  const met = new Set([...states.keys()].map((k) => k.split('|')[0]));
  const out = [];
  for (const it of model.items) {
    if (it.retired || it.iface || it.own || met.has(it.id) || !it.tiles || it.tiles.length < 3) continue;
    if (topicIds && !topicIds.includes(it.topicId)) continue;
    const unknown = it.tiles.filter((t) => !known.has(t.h));
    if (unknown.length === 1 && !PARTICLES.has(unknown[0].h)) out.push({ item: it, word: unknown[0].h });
  }
  return out;
}

/**
 * Build a Vocab session. Steps:
 *   { kind: 'build', itemId, targetKey, isNew? }     build the sentence from the English
 *   { kind: 'another', itemId }                       which other wording says the same?
 *   { kind: 'sameword', itemId, word }                a word you know, in a sentence you've met
 *   { kind: 'context', itemId, word }                 guess an unknown word from context
 * opts: { now, topicIds (topics in learning order; context guesses may look one topic ahead), rnd }
 */
export function buildVocabSession(model, states, opts) {
  const { now, topicIds = [], nextTopicIds = [], rnd = Math.random } = opts;
  const introduced = mainIntroduced(states);
  const vstate = (id) => states.get(`${id}|${VOCAB_SKILL}`);
  const topicOrder = new Map(topicIds.map((t, n) => [t, n]));
  const due = [];
  const fresh = [];
  const freshPatterns = [];
  const met = [];
  for (const it of model.items) {
    if (it.retired || it.iface || it.own) continue;
    const isPattern = it.topicId === PATTERN_TOPIC && it.examples && it.examples.length;
    if (!targetsOf(it).length) continue;
    // Patterns are open from the start in Vocab; other sentences once met in a main skill.
    if (!isPattern && !introduced.has(it.id)) continue;
    const st = vstate(it.id);
    if (!st) (isPattern ? freshPatterns : fresh).push(it);
    else {
      met.push(it);
      if (st.due <= now) due.push({ it, score: (now - st.due) / 86400000 + (st.lapses || 0) * 0.3 + (st.stage <= 1 ? 0.5 : 0) });
    }
  }
  const byOrder = (a, b) => (topicOrder.get(a.topicId) ?? 99) - (topicOrder.get(b.topicId) ?? 99) || a.order - b.order;
  fresh.sort(byOrder);
  freshPatterns.sort((a, b) => a.order - b.order);
  due.sort((a, b) => b.score - a.score);

  const pickTarget = (it) => {
    const ts = targetsOf(it);
    return ts[Math.floor(rnd() * ts.length)].key;
  };
  const reviewStep = (it) => {
    const st = vstate(it.id);
    if (it.otherWays && it.otherWays.length && st && st.stage >= 1 && rnd() < 0.5) return { kind: 'another', itemId: it.id };
    return { kind: 'build', itemId: it.id, targetKey: pickTarget(it) };
  };

  const steps = [];
  // Fewer new sentences when many reviews are waiting, so the backlog can't keep growing (never zero).
  const newCount = due.length >= 20 ? 1 : due.length >= 10 ? 3 : NEW_PER_SESSION;
  const news = [...freshPatterns.slice(0, 1), ...fresh].slice(0, newCount);
  const reviews = due.map((d) => reviewStep(d.it));
  // New sentences spaced between reviews.
  let r = 0;
  for (const it of news) {
    steps.push({ kind: 'build', itemId: it.id, targetKey: pickTarget(it), isNew: true });
    for (let k = 0; k < 2 && r < reviews.length; k++) steps.push(reviews[r++]);
  }
  while (r < reviews.length) steps.push(reviews[r++]);

  // Same word, new sentence: a word from a sentence in this session, in another sentence already met.
  const index = wordIndex(model);
  const used = new Set(steps.map((s) => s.itemId));
  let same = 0;
  for (const s of [...steps]) {
    if (same >= 2 || s.kind !== 'build') continue;
    const item = model.byId.get(s.itemId);
    const words = [item.focusWord, ...(item.tiles || []).map((t) => t.h)].filter((w) => w && !PARTICLES.has(w) && index.has(w));
    for (const w of words) {
      const other = (index.get(w) || []).find((o) => o.id !== item.id && !used.has(o.id) && introduced.has(o.id));
      if (other) {
        used.add(other.id);
        steps.splice(steps.indexOf(s) + 2, 0, { kind: 'sameword', itemId: other.id, word: w });
        same++;
        break;
      }
    }
  }

  // Guess from context: one or two sentences from the open topics or the next one.
  const ctx = contextCandidates(model, states, [...topicIds, ...nextTopicIds]);
  for (const c of shuffle(ctx, rnd).slice(0, 2)) {
    const at = Math.min(steps.length, 2 + Math.floor(rnd() * Math.max(1, steps.length - 2)));
    steps.splice(at, 0, { kind: 'context', itemId: c.item.id, word: c.word });
  }

  // Not much due: top up with extra practice on the weakest sentences already met (no stage moves).
  if (steps.length < 8) {
    met.sort((a, b) => vstate(a.id).stage - vstate(b.id).stage);
    for (const it of met) {
      if (steps.length >= 8) break;
      if (!steps.some((s) => s.itemId === it.id)) steps.push({ ...reviewStep(it), extra: true });
    }
  }
  return steps.slice(0, SESSION_MAX);
}

export function shuffle(a, rnd = Math.random) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isParticle(w) {
  return PARTICLES.has(w);
}

/** Every order waiting for her: syllabus alternatives she hasn't judged, and his new ones. */
export function ordersToCheck(model, decisions) {
  const out = [];
  for (const it of model.items) {
    if (it.retired || it.own) continue;
    for (const t of targetsOf(it)) {
      (t.orders || []).slice(1).forEach((o) => {
        const d = decisions.get(decisionKey(t.key, o));
        if (!d || d.status === 'draft') out.push({ target: t, order: o, source: 'syllabus' });
      });
    }
  }
  const byKey = new Map();
  for (const it of model.items) for (const t of targetsOf(it)) byKey.set(t.key, t);
  for (const [k, d] of decisions) {
    if (d.status !== 'pending') continue;
    const target = byKey.get(d.target_key);
    if (target) out.push({ target, order: k.slice(d.target_key.length + 1).split(' '), source: 'learner' });
  }
  return out;
}

/** Split a sentence into exactly the given tiles (any order), or null if it uses other words. */
export function segmentByTiles(text, tiles) {
  const bare = text.replace(/[。，！？.,!?、\s]/g, '');
  const rest = tiles.map((t) => t.h);
  const out = [];
  let i = 0;
  while (i < bare.length) {
    const hit = rest.filter((w) => bare.startsWith(w, i)).sort((a, b) => b.length - a.length)[0];
    if (!hit) return null;
    out.push(hit);
    rest.splice(rest.indexOf(hit), 1);
    i += hit.length;
  }
  return rest.length ? null : out;
}
