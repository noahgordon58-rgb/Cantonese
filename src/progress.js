// Progress bars and the plain-English "what you can now do" lines. Pure functions.

import { mastery, SKILLS } from './srs.js';

export const TIER_ORDER = ['copper', 'bronze', 'silver', 'gold', 'platinum'];

/**
 * Tier bar for one skill. Counts syllabus items only, so adding your own words or
 * her recordings never changes the size of a tier.
 * best: Map key `${itemId}|${skill}` -> best stage.
 * Returns { tier, pct (0..100), complete: boolean }.
 */
export function tierBar(model, skill, best) {
  for (const tier of TIER_ORDER) {
    const items = model.items.filter((i) => !i.own && !i.retired && i.tier === tier);
    if (!items.length) continue;
    const sum = items.reduce((s, i) => s + mastery(best.get(`${i.id}|${skill}`)), 0);
    const pct = (sum / items.length) * 100;
    if (pct < 100) return { tier, pct, complete: false };
  }
  return { tier: 'platinum', pct: 100, complete: true };
}

/** Progress across all skills for a set of items (used for topic and "your words" bars). */
export function itemsBar(items, best, skills = SKILLS.slice(0, 2)) {
  if (!items.length) return 0;
  let sum = 0;
  for (const i of items) for (const s of skills) sum += mastery(best.get(`${i.id}|${s}`));
  return (sum / (items.length * skills.length)) * 100;
}

/** Never let a displayed percentage go below one already shown. */
export function holdHighWater(previous, computed) {
  return Math.max(previous || 0, computed || 0);
}

const quote = (item) => `“${item.english}”${item.hanzi ? ` (${item.hanzi})` : ''}`;

/**
 * Lines for the end of a session, built from what actually changed.
 * before / after: Map of best stages. Returns up to 3 strings.
 */
export function canNowLines(model, before, after, topicIds) {
  const firsts = { speaking: [], listening: [], typing: [], reading: [], writing: [] };
  for (const [key, stage] of after) {
    if (stage >= 1 && !(before.get(key) >= 1)) {
      const [id, skill] = key.split('|');
      const item = model.byId.get(id);
      if (item && firsts[skill]) firsts[skill].push(item);
    }
  }
  const lines = [];
  const list = (items) =>
    items.length === 1 ? quote(items[0]) : `${items.slice(0, -1).map(quote).join(', ')} and ${quote(items[items.length - 1])}`;
  if (firsts.speaking.length) lines.push(`You can now say ${list(firsts.speaking.slice(0, 3))}.`);
  if (firsts.listening.length) lines.push(`You can now catch ${list(firsts.listening.slice(0, 3))} when she says it.`);
  if (firsts.typing.length) lines.push(`You can now type ${list(firsts.typing.slice(0, 2))} in Jyutping.`);
  if (firsts.reading.length) lines.push(`You can now read ${list(firsts.reading.slice(0, 2))}.`);
  if (firsts.writing.length) lines.push(`You can now write ${list(firsts.writing.slice(0, 2))} from memory.`);
  if (!lines.length) {
    const topic = model.topics.find((t) => t.id === topicIds[topicIds.length - 1]);
    const goal = topic && topic.canDo[0];
    lines.push(goal ? `Every review today makes this stick. You're working towards: ${lowerFirst(goal)}.` : 'Every review today makes this stick.');
  }
  return lines.slice(0, 3);
}

function lowerFirst(s) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
