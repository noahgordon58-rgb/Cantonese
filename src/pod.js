// Phrase of the day for Valerie. Pure functions, testable in Node.
//
// One phrase a day to say to her for real, picked from phrases already practised (speaking
// learnt at least once) that have had little real-life use, and suited to the time of day.

/** Local date as YYYY-MM-DD. */
export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/**
 * How well a phrase suits this hour: 0 = don't pick now, 1 = fine, 2 = especially good.
 * Only phrases tied to a time of day are restricted (good morning, good night, meals).
 */
export function timeFit(item, hour) {
  const en = (item.english || '').toLowerCase();
  const between = (a, b) => (a <= b ? hour >= a && hour < b : hour >= a || hour < b);
  if (/good morning/.test(en)) return between(4, 11) ? 2 : 0;
  if (/good afternoon/.test(en)) return between(12, 18) ? 2 : 0;
  if (/good evening/.test(en)) return between(17, 23) ? 2 : 0;
  if (/good ?night|sleep well|go to bed|going to bed/.test(en)) return between(19, 3) ? 2 : 0;
  if (/breakfast/.test(en)) return between(5, 11) ? 2 : 0;
  if (/lunch/.test(en)) return between(11, 15) ? 2 : 0;
  if (/dinner|food's ready|time to eat/.test(en)) return between(16, 22) ? 2 : 0;
  if (/\b(eat|eaten|food|hungry|delicious|tasty|full)\b/.test(en)) return between(11, 14) || between(17, 21) ? 2 : 1;
  return 1;
}

/** Small deterministic random from a string, so a day's pick is stable. */
function seeded(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/**
 * Pick today's phrase. best: Map `${id}|${skill}` -> best stage. states: Map -> state.
 * history: [{ day, item_id }] of earlier picks. Returns an item id or null.
 */
export function pickPhraseOfDay(model, best, states, history, { hour, day }) {
  const uses = new Map();
  for (const h of history) uses.set(h.item_id, (uses.get(h.item_id) || 0) + 1);
  const recent = new Set(history.filter((h) => daysBetween(h.day, day) < 14).map((h) => h.item_id));
  const rnd = seeded(day);
  let pick = null;
  for (const item of model.items) {
    if (item.retired || item.iface || !item.english) continue;
    if ((best.get(`${item.id}|speaking`) || 0) < 1) continue;
    const fit = timeFit(item, hour);
    if (!fit) continue;
    const st = states.get(`${item.id}|speaking`);
    const reps = st ? st.reps || 0 : 0;
    const score =
      fit * 1.5 +
      (item.podCandidate ? 2 : 0) +
      (item.type === 'phrase' ? 0.5 : 0) -
      (uses.get(item.id) || 0) * 2 -
      (recent.has(item.id) ? 5 : 0) -
      Math.min(reps, 20) * 0.05 +
      rnd() * 1.5;
    if (!pick || score > pick.score) pick = { id: item.id, score };
  }
  return pick ? pick.id : null;
}

function daysBetween(a, b) {
  return Math.abs(Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000;
}
