// Builds a practice session: the Daily 15 mix, the two-minute mode and targeted practice.
// Pure functions, testable in Node.

import { availableSkills } from './content.js';
import { urgency } from './srs.js';

/**
 * opts:
 *   now, minutes
 *   skills: array of skills allowed (default all)
 *   topicIds: topics to draw from (unlocked topics, or one chosen topic)
 *   includeOwn: include the learner's own words
 *   maxNew: new items to introduce
 * states: Map `${id}|${skill}` -> state; best: Map `${id}|${skill}` -> best stage
 * Returns an array of steps: { kind: 'intro' | 'exercise', itemId, skill, extra? }
 */
export function buildSession(model, states, best, opts) {
  const { now, skills = null, topicIds, includeOwn = true, maxNew = 5 } = opts;
  const allow = (s) => !skills || skills.includes(s);
  const pool = model.items.filter(
    (i) => !i.retired && ((i.own && includeOwn) || topicIds.includes(i.topicId))
  );
  const topicOrder = new Map(topicIds.map((t, n) => [t, n]));
  pool.sort((a, b) => (topicOrder.get(a.topicId) ?? 99) - (topicOrder.get(b.topicId) ?? 99) || a.order - b.order);

  const bestFor = (id) => {
    const o = {};
    for (const s of ['listening', 'speaking', 'reading', 'typing', 'writing']) o[s] = best.get(`${id}|${s}`) || 0;
    return o;
  };

  const due = [];
  const notDue = [];
  const fresh = [];
  for (const item of pool) {
    const skillsHere = availableSkills(item, bestFor(item.id)).filter(allow);
    const introduced = skillsHere.some((s) => states.get(`${item.id}|${s}`)) || states.get(`${item.id}|speaking`);
    if (!introduced) {
      if (!item.own) fresh.push(item);
      // Own words are already known, so they start as reviews rather than new items.
      else if (allow('speaking')) due.push({ itemId: item.id, skill: 'speaking', score: 0.1 });
      continue;
    }
    for (const skill of skillsHere) {
      const st = states.get(`${item.id}|${skill}`);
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

  // New items: intro card, then each of its skills a few steps later.
  const newSteps = [];
  for (const item of fresh.slice(0, maxNew)) {
    newSteps.push({ kind: 'intro', itemId: item.id });
    const skillsHere = availableSkills(item, {}).filter(allow);
    for (const s of skillsHere) newSteps.push({ kind: 'exercise', itemId: item.id, skill: s, isNew: true });
  }

  const reviews = due.map((d) => ({ kind: 'exercise', itemId: d.itemId, skill: d.skill }));
  let steps = interleave(newSteps, reviews);

  // Short queue: add some extra practice on the weakest items (does not move stages up).
  if (steps.length < 40) {
    notDue.sort((a, b) => a.stage - b.stage || b.lapses - a.lapses);
    for (const n of notDue.slice(0, 40 - steps.length)) steps.push({ kind: 'exercise', itemId: n.itemId, skill: n.skill, extra: true });
  }
  return spreadSameItem(steps);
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
      const j = out.findIndex((s, k) => k > i && s.itemId !== out[i].itemId && s.itemId !== out[i - 1].itemId);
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
