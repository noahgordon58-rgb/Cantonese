// Progress bars and the plain-English "what you can now do" lines. Pure functions.

import { mastery, SKILLS } from './srs.js';

export const TIER_ORDER = ['copper', 'bronze', 'silver', 'gold', 'platinum'];

// A tier is complete once about 90% of its phrases are mastered in that skill (Noah, 16 Dec).
// The bar shows progress towards that point, so it reads full at the moment of tier-up.
export const TIER_UP_AT = 0.9;

/**
 * Tier bar for one skill. Counts syllabus items only (not your own words, not the interface
 * words), against the tier's planned size, so adding words, recordings or new syllabus content
 * never changes the size of a tier.
 * best: Map key `${itemId}|${skill}` -> best stage.
 * held: { [tier]: highest % ever shown } for this skill. A tier once shown complete stays complete,
 *       even if content added later would lower its share: tiers never go backwards.
 * Returns { tier, pct (0..100, towards tier-up), raw (share mastered, 0..100), complete }.
 */
export function tierBar(model, skill, best, held = {}) {
  let last = null;
  for (const tier of TIER_ORDER) {
    const items = model.items.filter((i) => !i.own && !i.iface && !i.retired && i.tier === tier);
    if (!items.length) continue;
    last = tier;
    const sum = items.reduce((s, i) => s + mastery(best.get(`${i.id}|${skill}`)), 0);
    const raw = (sum / tierSize(model, tier, items.length)) * 100;
    const pct = Math.min(100, raw / TIER_UP_AT);
    if (pct < 100 && !((held[tier] || 0) >= 100)) return { tier, pct, raw, complete: false };
  }
  return { tier: last || 'platinum', pct: 100, raw: 100, complete: true };
}

/**
 * The number a tier bar counts against: the tier's planned size (syllabus tiers[].plan_items),
 * or the items written so far if that is larger. Counting against the plan means that writing
 * new content for a tier never makes its bar drop or stall (Noah, 17 Dec 2026).
 */
export function tierSize(model, tier, written) {
  const plan = (model.tiers || []).find((t) => t.id === tier);
  return Math.max(written, (plan && plan.plan_items) || 0) || 1;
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
    const chain = topicIds.filter((id) => {
      const t = model.topics.find((x) => x.id === id);
      return t && t.kind !== 'interface';
    });
    const topic = model.topics.find((t) => t.id === chain[chain.length - 1]);
    const goal = topic && topic.canDo[0];
    lines.push(goal ? `Every review today makes this stick. You're working towards: ${lowerFirst(goal)}.` : 'Every review today makes this stick.');
  }
  return lines.slice(0, 3);
}

function lowerFirst(s) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
