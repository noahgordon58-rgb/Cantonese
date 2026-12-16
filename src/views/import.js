// Add one word, or import a list (pasted text or a CSV/TSV file).

import { h, button, toast, add } from '../ui.js';
import { state, addOwnWords, seedKnownItems, setSoundalike } from '../store.js';
import { parseWordList } from '../wordlist.js';

export function renderImport(el, onDone) {
  // ---- One word ----
  const f = (name, label, ph, req = false) =>
    h('label.field', h('span.field-label', label), h('input.input', { name, placeholder: ph, required: req, autocomplete: 'off', autocapitalize: 'off' }));
  const one = h('form.card', {
    onsubmit: async (e) => {
      e.preventDefault();
      const d = new FormData(one);
      try {
        await importRows([{ english: d.get('english'), soundalike: d.get('soundalike'), hanzi: d.get('hanzi'), jyutping: d.get('jyutping') }], true);
        one.reset();
        toast('Word added');
        onDone && onDone();
      } catch (err) {
        toast(err.message, { kind: 'error' });
      }
    },
  },
    h('h2.section-title', 'Add a word'),
    f('english', 'English', 'e.g. water', true),
    f('soundalike', 'Your sound-alike', 'what it sounds like to you'),
    f('hanzi', 'Characters (optional)', '水'),
    f('jyutping', 'Jyutping (optional)', 'seoi2'),
    h('div.actions', button('Add', null, { type: 'submit' }))
  );

  // ---- A list ----
  const text = h('textarea.input', { rows: 6, placeholder: 'Paste your list: one word per line.\nFor example:\nwater, sore, 水, seoi2\nI / me, or, 我, ngo5', 'aria-label': 'Word list' });
  const file = h('input', { type: 'file', accept: '.csv,.tsv,.txt,text/plain,text/csv', 'aria-label': 'Choose a file' });
  const known = h('input', { type: 'checkbox', checked: true });
  const preview = h('div.preview');
  let parsed = [];
  let swapped = false;
  const showPreview = () => {
    parsed = parseWordList(text.value);
    if (swapped) parsed = parsed.map((r) => ({ ...r, english: r.soundalike, soundalike: r.english }));
    renderTable();
  };
  const renderTable = () => {
    if (!parsed.length) return preview.replaceChildren();
    preview.replaceChildren(
      h('p.meta', `Ready to import ${parsed.length} words. First few:`),
      h('table.preview-table',
        h('thead', h('tr', h('th', 'English'), h('th', 'Sound-alike'), h('th', 'Characters'), h('th', 'Jyutping'))),
        h('tbody', parsed.slice(0, 8).map((r) => h('tr', h('td', r.english || ''), h('td', r.soundalike || ''), h('td', r.hanzi || ''), h('td', r.jyutping || ''))))
      ),
      h('p.meta', 'If English and sound-alike are the wrong way round, swap them, or add a first row naming the columns (English, Sound-alike, Characters, Jyutping).'),
      h('div.actions', button('Swap English and sound-alike', () => {
        parsed = parsed.map((r) => ({ ...r, english: r.soundalike, soundalike: r.english }));
        swapped = !swapped;
        renderTable();
      }, { kind: 'secondary' }), button(`Import ${parsed.length} words`, async (e) => {
        e.currentTarget.disabled = true;
        try {
          const n = await importRows(parsed, known.checked);
          toast(`Imported ${n} words`);
          onDone && onDone();
        } catch (err) {
          e.currentTarget.disabled = false;
          toast(err.message, { kind: 'error' });
        }
      }))
    );
  };
  text.addEventListener('input', showPreview);
  file.addEventListener('change', async () => {
    if (file.files[0]) {
      text.value = await file.files[0].text();
      showPreview();
    }
  });
  const list = h('section.card',
    h('h2.section-title', 'Import a list'),
    h('p.meta', 'Paste from a spreadsheet or notes, or choose a CSV file. Columns can be English, sound-alike, characters and Jyutping in any order if the first row names them; otherwise I work out which is which.'),
    text,
    h('label.field', h('span.field-label', 'Or choose a file'), file),
    h('label.check', known, ' I already know these words (they start as reviews, spread over the coming days)'),
    preview
  );
  add(el, one, list);
}

/** Save rows. Words matching a syllabus phrase are linked to it instead of duplicated. */
async function importRows(rows, alreadyKnown) {
  const syllabusByHanzi = new Map();
  for (const i of state.model.items) if (!i.own && i.hanzi) syllabusByHanzi.set(i.hanzi.replace(/[。，！？.,!?\s]/g, ''), i);
  const existingOwn = new Set(state.ownRows.map((r) => `${r.hanzi || ''}|${r.english.toLowerCase()}`));
  const stamp = Date.now().toString(36);
  const newRows = [];
  const knownIds = [];
  rows.forEach((r, n) => {
    const english = (r.english || '').trim();
    if (!english) return;
    const hanzi = (r.hanzi || '').trim() || null;
    const match = hanzi && syllabusByHanzi.get(hanzi.replace(/[。，！？.,!?\s]/g, ''));
    if (match) {
      if (r.soundalike) setSoundalike(match.id, r.soundalike);
      knownIds.push(match.id);
      return;
    }
    if (existingOwn.has(`${hanzi || ''}|${english.toLowerCase()}`)) return;
    const id = `w-${stamp}-${String(n).padStart(4, '0')}`;
    // Imported lists are marked 'import' until the learner confirms each sound-alike on the check screen.
    newRows.push({ id, owner: state.user.id, english, hanzi, jyutping: (r.jyutping || '').trim() || null, note: (r.note || '').trim() || null, source: rows.length > 1 ? 'import' : 'added' });
    if (r.soundalike) setSoundalike(id, r.soundalike);
    knownIds.push(id);
  });
  if (newRows.length) await addOwnWords(newRows);
  if (alreadyKnown) seedKnownItems(knownIds);
  else seedKnownItems(knownIds, 5);
  return knownIds.length;
}
