// Builds a practice session: the Daily 15 mix, the two-minute mode and targeted practice
// (by skill, topic and focus). Pure functions, testable in Node.

import { availableSkills } from './content.js';
import { urgency, isStruggling, SKILLS } from './srs.js';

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

/**
 * opts:
 *   now, minutes
 *   skills: array of skills allowed (default all)
 *   topicIds: topics to draw from (unlocked topics, or one chosen topic)
 *   includeOwn: include the learner's own words
 *   maxNew: new items to introduce (the base before balancing)
 *   balance: adjust maxNew to today's review load (Mix only)
 *   focus: 'mix' (default) | 'recap' (only items already met) | 'new' (only new items, capped,
 *          each rechecked at the end) | 'struggling' (recent misses, tone "close", flagged items)
 * states: Map `${id}|${skill}` -> state; best: Map `${id}|${skill}` -> best stage
 * Returns an array of steps: { kind: 'intro' | 'exercise', itemId, skill, extra?, isNew?, recheck? }
 */
export function buildSession(model, states, best, opts) {
  const { now, skills = null, topicIds, includeOwn = true, maxNew = 5, balance = false, focus = 'mix' } = opts;
  const allow = (s) => !skills || skills.includes(s);
  const pool = model.items.filter(
    (i) => !i.retired && ((i.own && includeOwn) || topicIds.includes(i.topicId))
  );
  const topicOrder = new Map(topicIds.map((t, n) => [t, n]));
  pool.sort((a, b) => (topicOrder.get(a.topicId) ?? 99) - (topicOrder.get(b.topicId) ?? 99) || a.order - b.order);

  const bestFor = (id) => {
    const o = {};
    for (const s of SKILLS) o[s] = best.get(`${id}|${s}`) || 0;
    return o;
  };

  const due = [];
  const notDue = [];
  const struggling = [];
  const fresh = [];
  const freshIface = [];
  for (const item of pool) {
    const skillsHere = availableSkills(item, bestFor(item.id)).filter(allow);
    const introduced = skillsHere.some((s) => states.get(`${item.id}|${s}`)) || states.get(`${item.id}|speaking`);
    if (!introduced) {
      if (item.iface) {
        // Interface words for topic names wait until that topic is open.
        const m = /^topic:(.+)$/.exec(item.uiLabel || '');
        if (!m || topicIds.includes(m[1])) freshIface.push(item);
      } else if (!item.own) fresh.push(item);
      // Own words are already known, so they start as reviews rather than new items.
      else if (allow('speaking')) due.push({ itemId: item.id, skill: 'speaking', score: 0.1 });
      continue;
    }
    for (const skill of skillsHere) {
      const k = `${item.id}|${skill}`;
      const st = states.get(k);
      if (st && isStruggling(st, best.get(k))) {
        struggling.push({ itemId: item.id, skill, score: (st.flagged ? 2 : 0) + (st.lapses || 0) * 0.5 + (st.closeRun || 0) * 0.3 - st.stage * 0.1 });
      }
      if (!st) {
        // A skill that just unlocked (e.g. reading after first speaking): treat as due now.
        due.push({ itemId: item.id, skill, score: 0.4 });
      } else if (st.due <= now) {
        due.push({ itemId: item.id, skill, score: urgency(st, now) });
      } else {
        notDue.push({ itemId: item.id, skill, stage: st.stage, lapses: st.lapses });
      }
    }
  }
  due.sort((a, b) => b.score - a.score);

  if (focus === 'struggling') {
    struggling.sort((a, b) => b.score - a.score);
    // Each struggling item once, then (if time allows) once more later in the session.
    const once = struggling.map((s) => ({ kind: 'exercise', itemId: s.itemId, skill: s.skill }));
    const again = once.length > 1 ? once.map((s) => ({ ...s, extra: true })) : [];
    return spreadSameItem([...once, ...again]);
  }

  const reviews = due.map((d) => ({ kind: 'exercise', itemId: d.itemId, skill: d.skill }));

  if (focus === 'recap') {
    const steps = [...reviews];
    padWithExtras(steps, notDue);
    return spreadSameItem(steps);
  }

  // New items: at most one interface word per session, the rest from the topics.
  const limit = focus === 'new' ? NEW_CAP : balance ? newBudget(maxNew, due.length) : maxNew;
  const picks = [];
  const ifaceTake = limit >= 2 && freshIface.length ? 1 : 0;
  picks.push(...freshIface.slice(0, ifaceTake));
  picks.push(...fresh.slice(0, limit - picks.length));
  if (picks.length < limit) picks.push(...freshIface.slice(ifaceTake, ifaceTake + limit - picks.length));
  const skillsOf = (item) => availableSkills(item, {}).filter(allow);

  if (focus === 'new') {
    // Round 1: each item's intro and first exercise. Round 2: its other skills, so each item's
    // exercises are spaced apart. Then every new item once more before the session ends.
    const first = [];
    const second = [];
    const rechecks = [];
    for (const item of picks) {
      const [s0, ...rest] = skillsOf(item);
      first.push({ kind: 'intro', itemId: item.id });
      if (s0) first.push({ kind: 'exercise', itemId: item.id, skill: s0, isNew: true });
      for (const s of rest) second.push({ kind: 'exercise', itemId: item.id, skill: s, isNew: true });
      if (s0) rechecks.push({ kind: 'exercise', itemId: item.id, skill: rest.includes('speaking') ? 'speaking' : s0, extra: true, recheck: true });
    }
    return [...first, ...second, ...rechecks];
  }

  const newSteps = [];
  for (const item of picks) {
    newSteps.push({ kind: 'intro', itemId: item.id });
    for (const s of skillsOf(item)) newSteps.push({ kind: 'exercise', itemId: item.id, skill: s, isNew: true });
  }

  const steps = interleave(newSteps, reviews);
  padWithExtras(steps, notDue);
  return spreadSameItem(steps);
}

/** Short queue: add some extra practice on the weakest items (does not move stages up). */
function padWithExtras(steps, notDue) {
  if (steps.length >= 40) return;
  notDue.sort((a, b) => a.stage - b.stage || b.lapses - a.lapses);
  for (const n of notDue.slice(0, 40 - steps.length)) steps.push({ kind: 'exercise', itemId: n.itemId, skill: n.skill, extra: true });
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

/** Pick a strong item to finish on, so sessions end on a win. */
export function pickFinisher(model, states, best, usedIds) {
  let pick = null;
  for (const [key, st] of states) {
    const [id, skill] = key.split('|');
    if (skill !== 'speaking' && skill !== 'listening') continue;
    if (usedIds.has(id)) continue;
    const item = model.byId.get(id);
    if (!item || item.retired) continue;
    if (skill === 'listening' && !item.audioNatural) continue;
    if (!pick || st.stage > pick.stage || (st.stage === pick.stage && st.lapses < pick.lapses)) {
      pick = { itemId: id, skill, stage: st.stage, lapses: st.lapses };
    }
  }
  return pick && pick.stage >= 1 ? { kind: 'exercise', itemId: pick.itemId, skill: pick.skill, extra: true, finisher: true } : null;
}
