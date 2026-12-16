// Adding the learner's own words: used by the import screen and by the one-off merge of
// the word list from his notebook (content/starter-words.json).

import { state, addOwnWords, seedKnownItems, setSoundalike } from './store.js';

const bare = (s) => (s || '').replace(/[。，！？.,!?\s]/g, '');

/**
 * Save rows ({ english, soundalike, hanzi, jyutping, note }). Safe to run twice:
 * words already saved (same characters and English) are skipped, and words matching a
 * syllabus phrase are linked to it instead of duplicated.
 * opts.alreadyKnown: start as reviews spread over the coming days (25 a day).
 * opts.keepSoundalikes: never overwrite a sound-alike the learner already has.
 * Returns the number of words added or linked.
 */
export async function importWords(rows, { alreadyKnown = true, keepSoundalikes = false } = {}) {
  const syllabusByHanzi = new Map();
  for (const i of state.model.items) if (!i.own && i.hanzi) syllabusByHanzi.set(bare(i.hanzi), i);
  const existingOwn = new Set(state.ownRows.map((r) => `${r.hanzi || ''}|${r.english.toLowerCase()}`));
  const stamp = Date.now().toString(36);
  const newRows = [];
  const knownIds = [];
  const setSa = (id, v) => {
    if (!v) return;
    if (keepSoundalikes && state.notes.get(id)) return;
    setSoundalike(id, v);
  };
  rows.forEach((r, n) => {
    const english = (r.english || '').trim();
    if (!english) return;
    const hanzi = (r.hanzi || '').trim() || null;
    const match = hanzi && syllabusByHanzi.get(bare(hanzi));
    if (match) {
      setSa(match.id, r.soundalike);
      knownIds.push(match.id);
      return;
    }
    const key = `${hanzi || ''}|${english.toLowerCase()}`;
    if (existingOwn.has(key)) return;
    existingOwn.add(key);
    const id = `w-${stamp}-${String(n).padStart(4, '0')}`;
    // Imported lists are marked 'import' until the learner confirms each sound-alike on the check screen.
    newRows.push({ id, owner: state.user.id, english, hanzi, jyutping: (r.jyutping || '').trim() || null, note: (r.note || '').trim() || null, source: rows.length > 1 ? 'import' : 'added' });
    setSa(id, r.soundalike);
    knownIds.push(id);
  });
  if (newRows.length) await addOwnWords(newRows);
  seedKnownItems(knownIds, alreadyKnown ? 25 : 5);
  return newRows.length;
}

const STARTER_KEY = 'starter-words-v1';

/**
 * One-off: add the words from Noah's notebook to his account. Runs only for the learner,
 * only after a successful sync (so we know which words already exist), and only once per
 * phone; running again elsewhere is harmless because existing words are skipped.
 */
export async function mergeStarterWords() {
  if (!state.member || state.member.role !== 'learner' || !state.lastSync || state.syncError) return 0;
  const flag = `cz:v1:${state.user.id}:${STARTER_KEY}`;
  if (localStorage.getItem(flag)) return 0;
  const res = await fetch('content/starter-words.json', { cache: 'no-cache' });
  if (!res.ok) return 0;
  const rows = await res.json();
  const added = await importWords(rows, { alreadyKnown: true, keepSoundalikes: true });
  localStorage.setItem(flag, new Date().toISOString());
  return added;
}
