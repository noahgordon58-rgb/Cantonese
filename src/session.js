// Builds a practice session: the Daily 15 mix, the two-minute mode and targeted practice
// (by skill, topic and focus). Pure functions, testable in Node.

import { availableSkills } from './content.js';
import { urgency, isStruggling, SKILLS, CORE_SKILLS, EXTRA_SKILLS } from './srs.js';

export const FOCUSES = ['recap', 'mix', 'new', 'struggling'];
// New focus: at most this many new items in one session, each checked again before the end.
export const NEW_CAP = 10;

/**
 * How many new items to bring in, given how many reviews are due today.
 * Light days get a couple more than usual, heavy days fewer (never zero, so new
 * material never stalls completely). Never shown to the learner as a number.
 */
export function newBudget(base, dueCount) {
  if (base <= 0) return 0;
  const LIGHT = 10;
  const HEAVY = 45;
  if (dueCount <= LIGHT) return base + 2;
  if (dueCount >= HEAVY) return 1;
  const f = (dueCount - LIGHT) / (HEAVY - LIGHT);
  return Math.max(1, Math.round(base + 2 - f * (base + 1)));
}

/** The phrase's review card: its speaking state (which holds the schedule), else its listening state. */
export function cardOf(states, id) {
  return states.get(`${id}|speaking`) || states.get(`${id}|listening`) || null;
}

/**
 * True if a due card should be a quick "Still know it?" instead of a normal review:
 * the learner's own words, and syllabus phrases seeded from his word list (never reviewed yet,
 * or already confirmed as known). Answering "no" once puts it into normal practice for good.
 */
export function isKnownCheck(item, card) {
  if (!card) return !!item.own;
  if (card.practise) return false;
  return !!(item.own || card.known || ((card.reps || 0) === 0 && !card.lastResult));
}

/** Which way to review a card this time: alternate hearing and saying (hearing needs her audio). */
export function cardFormat(item, card, allow = () => true) {
  const opts = (item.audioNatural ? ['listening', 'speaking'] : ['speaking']).filter(allow);
  if (!opts.length) return null;
  if (opts.length === 1) return opts[0];
  return card && card.lastFormat === 'speaking' ? 'listening' : 'speaking';
}

/**
 * opts:
 *   now, minutes
 *   skills: array of skills allowed (default: the daily card, hearing and saying)
 *           A single reading, typing or writing skill gives that optional practice on its own schedule.
 *   topicIds: topics to draw from (unlocked topics, or one chosen topic)
 *   includeOwn: include the learner's own words
 *   maxNew: new items to introduce (the base before balancing)
 *   balance: adjust maxNew to today's review load (Mix only)
 *   focus: 'mix' (default) | 'recap' (only items already met) | 'new' (only new items, capped,
 *          each rechecked at the end) | 'struggling' (recent misses, tone "close", flagged items)
 * states: Map `${id}|${skill}` -> state; best: Map `${id}|${skill}` -> best stage
 * Returns an array of steps:
 *   { kind: 'intro', itemId }
 *   { kind: 'exercise', itemId, skill, card?, extra?, isNew?, recheck? }  card: the daily card (hearing or saying)
 *   { kind: 'known', itemId }                                              "Still know it?"
 */
export function buildSession(model, states, best, opts) {
  const { skills = null } = opts;
  if (skills && skills.length && skills.every((s) => EXTRA_SKILLS.includes(s))) return buildExtraSession(model, states, best, opts);
  return buildCardSession(model, states, best, opts);
}

function poolFor(model, topicIds, includeOwn) {
  const pool = model.items.filter((i) => !i.retired && ((i.own && includeOwn) || topicIds.includes(i.topicId)));
  const topicOrder = new Map(topicIds.map((t, n) => [t, n]));
  pool.sort((a, b) => (topicOrder.get(a.topicId) ?? 99) - (topicOrder.get(b.topicId) ?? 99) || a.order - b.order);
  return pool;
}

// Most "Still know it?" checks in one session (they take a few seconds each).
export const KNOWN_PER_SESSION = 30;

function buildCardSession(model, states, best, opts) {
  const { now, skills = null, topicIds, includeOwn = true, maxNew = 5, balance = false, focus = 'mix' } = opts;
  const allow = (s) => (!skills || skills.includes(s)) && CORE_SKILLS.includes(s);
  const pool = poolFor(model, topicIds, includeOwn);

  const due = [];
  const known = [];
  const notDue = [];
  const struggling = [];
  const fresh = [];
  const freshIface = [];
  for (const item of pool) {
    const card = cardOf(states, item.id);
    if (!card) {
      if (item.own) {
        // Own words are already known: a quick check, not a lesson.
        if (focus !== 'new' && allow('speaking')) known.push({ kind: 'known', itemId: item.id });
      } else if (item.iface) {
        // Interface words for topic names wait until that topic is open.
        const m = /^topic:(.+)$/.exec(item.uiLabel || '');
        if (!m || topicIds.includes(m[1])) freshIface.push(item);
      } else fresh.push(item);
      continue;
    }
    // Listening-only practice still plays known words she has recorded, as normal listening.
    if (isKnownCheck(item, card) && allow('speaking')) {
      if (card.due <= now && focus !== 'new' && focus !== 'struggling' && allow('speaking')) known.push({ kind: 'known', itemId: item.id });
      continue;
    }
    const format = cardFormat(item, card, allow);
    if (!format) continue;
    if (isStruggling(card, best.get(`${item.id}|speaking`))) {
      struggling.push({ itemId: item.id, skill: format, score: (card.flagged ? 2 : 0) + (card.lapses || 0) * 0.5 + (card.closeRun || 0) * 0.3 - card.stage * 0.1 });
    }
    if (card.due <= now) due.push({ itemId: item.id, skill: format, score: urgency(card, now) });
    else notDue.push({ itemId: item.id, skill: format, stage: card.stage, lapses: card.lapses });
  }
  due.sort((a, b) => b.score - a.score);
  const ex = (d, more = {}) => ({ kind: 'exercise', itemId: d.itemId, skill: d.skill, card: true, ...more });

  if (focus === 'struggling') {
    struggling.sort((a, b) => b.score - a.score);
    // Each struggling item once, then (if time allows) once more later in the session.
    const once = struggling.map((s) => ex(s));
    const again = once.length > 1 ? once.map((s) => ({ ...s, extra: true })) : [];
    return spreadSameItem([...once, ...again]);
  }

  const reviews = due.map((d) => ex(d));
  const checks = known.slice(0, KNOWN_PER_SESSION);

  if (focus === 'recap') {
    const steps = mixIn([...reviews], checks);
    padWithExtras(steps, notDue, true);
    return spreadSameItem(steps);
  }

  // New items: at most one interface word per session, the rest from the topics.
  // The load that slows new items down is the normal reviews due (quick checks don't count).
  const limit = focus === 'new' ? NEW_CAP : balance ? newBudget(maxNew, due.length) : maxNew;
  const picks = [];
  const ifaceTake = limit >= 2 && freshIface.length ? 1 : 0;
  picks.push(...freshIface.slice(0, ifaceTake));
  picks.push(...fresh.slice(0, limit - picks.length));
  if (picks.length < limit) picks.push(...freshIface.slice(ifaceTake, ifaceTake + limit - picks.length));
  const skillsOf = (item) => (item.audioNatural ? ['speaking', 'listening'] : ['speaking']).filter(allow);

  if (focus === 'new') {
    // Round 1: each item's intro and first exercise. Round 2: hearing it, so each item's
    // exercises are spaced apart. Then every new item once more before the session ends.
    const first = [];
    const second = [];
    const rechecks = [];
    for (const item of picks) {
      const [s0, ...rest] = skillsOf(item);
      first.push({ kind: 'intro', itemId: item.id });
      if (s0) first.push({ kind: 'exercise', itemId: item.id, skill: s0, card: true, isNew: true });
      for (const s of rest) second.push({ kind: 'exercise', itemId: item.id, skill: s, card: true, isNew: true });
      if (s0) rechecks.push({ kind: 'exercise', itemId: item.id, skill: s0, card: true, extra: true, recheck: true });
    }
    return [...first, ...second, ...rechecks];
  }

  const newSteps = [];
  for (const item of picks) {
    newSteps.push({ kind: 'intro', itemId: item.id });
    for (const s of skillsOf(item)) newSteps.push({ kind: 'exercise', itemId: item.id, skill: s, card: true, isNew: true });
  }

  const steps = mixIn(interleave(newSteps, reviews), checks);
  padWithExtras(steps, notDue, true);
  return spreadSameItem(steps);
}

/** Optional practice in reading, typing or writing: phrases already met, on that skill's own schedule. */
function buildExtraSession(model, states, best, opts) {
  const { now, skills, topicIds, includeOwn = true, focus = 'mix' } = opts;
  const pool = poolFor(model, topicIds, includeOwn);
  const due = [];
  const notDue = [];
  const struggling = [];
  for (const item of pool) {
    if (!cardOf(states, item.id)) continue;
    const bestBy = {};
    for (const s of SKILLS) bestBy[s] = best.get(`${item.id}|${s}`) || 0;
    for (const skill of availableSkills(item, bestBy).filter((s) => skills.includes(s))) {
      const k = `${item.id}|${skill}`;
      const st = states.get(k);
      if (st && isStruggling(st, best.get(k))) struggling.push({ kind: 'exercise', itemId: item.id, skill });
      if (!st) due.push({ itemId: item.id, skill, score: 0.4 });
      else if (st.due <= now) due.push({ itemId: item.id, skill, score: urgency(st, now) });
      else notDue.push({ itemId: item.id, skill, stage: st.stage, lapses: st.lapses });
    }
  }
  if (focus === 'struggling') return spreadSameItem(struggling);
  if (focus === 'new') return [];
  // Shorter first among equals: reading and writing start with single words (Noah, 19 Dec).
  const han = (id) => [...((model.byId.get(id) || {}).hanzi || '')].filter((c) => /\p{Script=Han}/u.test(c)).length;
  due.sort((a, b) => b.score - a.score || han(a.itemId) - han(b.itemId));
  const steps = due.map((d) => ({ kind: 'exercise', itemId: d.itemId, skill: d.skill }));
  padWithExtras(steps, notDue, false);
  return spreadSameItem(steps);
}

/** Spread quick "Still know it?" checks through a session rather than in one block. */
function mixIn(steps, checks) {
  if (!checks.length) return steps;
  if (!steps.length) return [...checks];
  const out = [];
  const every = Math.max(1, Math.floor(steps.length / checks.length));
  let c = 0;
  steps.forEach((s, n) => {
    out.push(s);
    if ((n + 1) % every === 0 && c < checks.length) {
      // Never between an intro and its first exercise.
      if (s.kind !== 'intro') out.push(checks[c++]);
    }
  });
  while (c < checks.length) out.push(checks[c++]);
  return out;
}

/** Short queue: add some extra practice on the weakest items (does not move stages up). */
function padWithExtras(steps, notDue, card) {
  if (steps.length >= 40) return;
  notDue.sort((a, b) => a.stage - b.stage || b.lapses - a.lapses);
  for (const n of notDue.slice(0, 40 - steps.length)) steps.push({ kind: 'exercise', itemId: n.itemId, skill: n.skill, extra: true, ...(card ? { card: true } : {}) });
}

/** Put new-item steps in between reviews so a new item's exercises are spaced out. */
function interleave(newSteps, reviews) {
  if (!newSteps.length) return reviews;
  const out = [];
  let r = 0;
  for (const step of newSteps) {
    out.push(step);
    if (step.kind === 'exercise') {
      for (let k = 0; k < 2 && r < reviews.length; k++) out.push(reviews[r++]);
    }
  }
  while (r < reviews.length) out.push(reviews[r++]);
  return out;
}

/** Avoid the same item twice in a row where possible (an intro followed by its own exercise is allowed). */
export function spreadSameItem(steps) {
  const out = [...steps];
  for (let i = 1; i < out.length; i++) {
    if (out[i].itemId === out[i - 1].itemId && out[i - 1].kind === 'exercise') {
      // Never pull an intro or a new item's exercise forward (it could land before its intro).
      const j = out.findIndex((s, k) => k > i && s.itemId !== out[i].itemId && s.itemId !== out[i - 1].itemId && s.kind !== 'intro' && !s.isNew);
      if (j > 0) [out[i], out[j]] = [out[j], out[i]];
    }
  }
  return out;
}

/** Pick a strong item to finish on, so sessions end on a win (a normal card, not a quick check). */
export function pickFinisher(model, states, best, usedIds) {
  let pick = null;
  for (const [key, st] of states) {
    const [id, skill] = key.split('|');
    if (skill !== 'speaking') continue;
    if (usedIds.has(id)) continue;
    const item = model.byId.get(id);
    if (!item || item.retired || isKnownCheck(item, st)) continue;
    if (!pick || st.stage > pick.stage || (st.stage === pick.stage && st.lapses < pick.lapses)) {
      pick = { itemId: id, stage: st.stage, lapses: st.lapses, item };
    }
  }
  if (!pick || pick.stage < 1) return null;
  // Finish on hearing it when she has recorded it (the easier format), else saying it.
  return { kind: 'exercise', itemId: pick.itemId, skill: pick.item.audioNatural ? 'listening' : 'speaking', card: true, extra: true, finisher: true };
}
