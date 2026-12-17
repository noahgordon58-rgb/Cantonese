// Her side: record requested phrases, approve or correct the wording.

import { h, button, jyutping, toast, fill, add } from '../ui.js';
import { state, openTopicIds, saveNativeRow, nativeRow, syncAll, partnersPhrase, decideOrder, fixOrder } from '../store.js';
import { ordersToCheck } from '../vocab.js';
import { recordingQueue, INTERFACE_KIND } from '../content.js';
import { listenControls } from './exercises.js';
import { uploadAudio, audioBlob } from '../api.js';
import * as audio from '../audio.js';
import { recordButton, micErrorText } from './exercises.js';
import { navigate } from '../router.js';
import { analyse } from '../pitch.js';

function learnerName() {
  const l = state.members.find((m) => m.role === 'learner');
  return l ? l.display_name : 'your partner';
}

function queue() {
  // Her list covers every topic the learner can see, plus the next one so she can work ahead.
  const open = openTopicIdsForNative();
  return recordingQueue(state.model, open);
}

function openTopicIdsForNative() {
  const ordered = [...state.model.topics].sort((a, b) => a.order - b.order).filter((t) => t.status === 'detailed');
  // She doesn't have his progress, so use what she has recorded: everything up to the first topic not finished, plus one.
  const out = [];
  for (const t of ordered) {
    out.push(t.id);
    const finished = t.itemIds.every((id) => {
      const r = nativeRow(id);
      return r && r.audio_natural && r.approved;
    });
    if (!finished) break;
  }
  // The words behind the app's buttons come last, so she can record and check them too.
  const iface = state.model.topics.filter((t) => t.kind === INTERFACE_KIND).map((t) => t.id);
  return out.length ? [...out, ...iface] : openTopicIds();
}

/** The phrase he is trying on her today, so she can listen out for it. */
function phraseCard() {
  const row = partnersPhrase();
  if (!row) return null;
  const item = state.model.byId.get(row.item_id);
  if (!item) return null;
  const name = learnerName();
  const status = row.understood === true
    ? `${name} said it and you understood. 👏`
    : row.understood === false
      ? `${name} said it, but it didn't land. It's gone into ${name}'s practice list for extra work.`
      : row.said_at
        ? `${name} has said it to you today.`
        : `Listen out for it: ${name} will try it on you today.`;
  return h('section.card.pod',
    h('h2.section-title', `${name}'s phrase of the day`),
    item.hanzi ? h('div.hanzi.pod-hanzi', { lang: 'zh-HK' }, item.hanzi) : null,
    item.jyutping ? jyutping(item.jyutping) : null,
    h('p.english', item.english),
    listenControls(item),
    h('p.meta', status)
  );
}

function entryId(e) {
  return e.kind === 'item' ? e.item.id : e.kind === 'dialogue' ? e.dialogue.id : e.toneSet.id;
}

function entryStatus(e) {
  const r = nativeRow(entryId(e));
  if (r && r.audio_natural && r.approved) return 'done';
  if (r && (r.audio_natural || r.approved)) return 'part';
  return 'todo';
}

/**
 * Word orders for her to judge (Vocab): other ways of ordering a sentence's words that the
 * course suggests, and orders he built that weren't listed. Hers is the final say.
 */
function wordOrdersCard() {
  const list = ordersToCheck(state.model, state.orders);
  if (!list.length) return null;
  const name = learnerName();
  const jpOf = (order, tiles) => order.map((w) => (tiles.find((t) => t.h === w) || {}).j || '').join(' ');
  const card = h('section.card.orders-card',
    h('h2.section-title', 'Word orders to check'),
    h('p.meta', `Cantonese often allows more than one word order. Is each of these natural? ${name} is marked right for the ones you say yes to.`)
  );
  const ul = h('ul.order-list');
  for (const { target, order, source } of list.slice(0, 30)) {
    const li = h('li.order-row',
      h('p.english', target.english),
      h('p.meta', 'Usual order: ', h('span', { lang: 'zh-HK' }, target.orders[0].join(''))),
      h('p.order-new', { lang: 'zh-HK' }, order.join(''), ' ', h('span.meta', jpOf(order, target.tiles))),
      h('p.meta', source === 'learner' ? `${name} built this order.` : 'Suggested by the course.'),
      h('div.actions.actions-start',
        button('Natural', () => decide('approved'), { kind: 'secondary' }),
        button('Not natural', () => showFix(), { kind: 'secondary' })
      )
    );
    const decide = (status) => {
      decideOrder(target, order, status, source);
      li.replaceChildren(h('p.meta', status === 'approved' ? `Saved: natural. ${order.join('')}` : `Saved: not natural. ${order.join('')}`));
    };
    // Not natural: she can say how she would put it (and why). Her version wins.
    const showFix = () => {
      const say = h('input.input', { name: 'fix', lang: 'zh-HK', value: target.orders[0].join(''), autocomplete: 'off', 'aria-label': 'How you would say it' });
      const why = h('input.input', { name: 'note', placeholder: 'Optional: why, or when people say it', autocomplete: 'off', 'aria-label': 'Note' });
      li.replaceChildren(
        h('p.english', target.english),
        h('p.order-new', { lang: 'zh-HK' }, order.join('')),
        h('form', {
          onsubmit: async (e) => {
            e.preventDefault();
            try {
              const kind = await fixOrder(target, order, source, say.value, why.value);
              li.replaceChildren(h('p.meta', kind === 'order'
                ? `Saved: ${say.value.trim()} counts as right for ${name}.`
                : kind === 'sentence'
                  ? `Saved: the sentence is now ${say.value.trim()} everywhere.`
                  : `Saved: not natural. ${order.join('')}`));
            } catch (err) {
              console.error(err);
              toast("Couldn't save that. Check your connection and try again.", { kind: 'error' });
            }
          },
        },
        h('label.field', h('span.field-label', 'How would you say it?'), say),
        h('label.field', h('span.field-label', 'Note'), why),
        h('div.actions.actions-start', button('Save', null, { type: 'submit' }), button('Just mark it not natural', () => decide('rejected'), { kind: 'link' })))
      );
      say.focus();
    };
    add(ul, li);
  }
  add(card, ul);
  return card;
}

/**
 * Word meanings for her to check (the tap-a-word meanings in Vocab), for words in the phrases
 * she has open. "Right" approves; "Fix" lets her write a better meaning and a note.
 */
function wordMeaningsCard() {
  const open = new Set(openTopicIdsForNative());
  const words = [];
  const seen = new Set();
  for (const it of state.model.items) {
    if (it.retired || it.own || !open.has(it.topicId)) continue;
    for (const t of it.tiles || []) {
      if (seen.has(t.h) || !state.model.glossary[t.h]) continue;
      seen.add(t.h);
      const r = nativeRow(`g:${t.h}`);
      if (!r || !(r.approved || r.english_override)) words.push(t);
    }
  }
  if (!words.length) return null;
  const ul = h('ul.order-list');
  for (const t of words.slice(0, 15)) {
    const id = `g:${t.h}`;
    const li = h('li.order-row');
    const save = async (patch) => {
      try {
        await saveNativeRow({ ...(nativeRow(id) || {}), item_id: id, ...patch });
        li.replaceChildren(h('p.meta', `Saved: ${t.h} = ${state.model.glossary[t.h]}`));
      } catch (err) {
        console.error(err);
        toast("Couldn't save that. Check your connection and try again.", { kind: 'error' });
      }
    };
    const showFix = () => {
      const meaning = h('input.input', { value: state.model.glossary[t.h], autocomplete: 'off', 'aria-label': 'Better meaning' });
      const note = h('input.input', { placeholder: 'Optional note', autocomplete: 'off', 'aria-label': 'Note' });
      li.replaceChildren(
        h('p.order-new', { lang: 'zh-HK' }, t.h, ' ', h('span.meta', t.j)),
        h('form', { onsubmit: (e) => { e.preventDefault(); save({ english_override: meaning.value.trim() || null, note: note.value.trim() || null, approved: true }); } },
          h('label.field', h('span.field-label', 'Meaning'), meaning),
          h('label.field', h('span.field-label', 'Note'), note),
          h('div.actions.actions-start', button('Save', null, { type: 'submit' })))
      );
    };
    add(li,
      h('p.order-new', { lang: 'zh-HK' }, t.h, ' ', h('span.meta', t.j)),
      h('p', state.model.glossary[t.h]),
      h('div.actions.actions-start', button('Right', () => save({ approved: true }), { kind: 'secondary' }), button('Fix', () => showFix(), { kind: 'secondary' }))
    );
    add(ul, li);
  }
  return h('section.card.meanings-card',
    h('h2.section-title', 'Word meanings to check'),
    h('p.meta', `${learnerName()} taps a word in a sentence to see these. Is each meaning right? Fix any that aren't: your version wins.`),
    ul
  );
}

export function renderNativeHome(main) {
  const q = queue();
  const todo = q.filter((e) => entryStatus(e) !== 'done');
  const groups = new Map();
  for (const e of q) {
    const label = e.kind === 'item' && e.item.own ? `${learnerName()}'s own words` : (state.model.topics.find((t) => t.id === (e.topic ? e.topic.id : e.item.topicId)) || {}).title;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(e);
  }
  const first = todo[0];
  fill(main, 
    h('header.page-head', h('p.eyebrow', `Hello${state.member ? `, ${state.member.display_name}` : ''}`), h('h1', 'Recordings')),
    phraseCard(),
    wordOrdersCard(),
    wordMeaningsCard(),
    h('section.card.hero.hero-bamboo',
      h('p', `${learnerName()} learns from your voice. Say each phrase the way you naturally would at home, then confirm the wording or fix it. Your version always wins.`),
      first ? h('div.actions.actions-start', button(todo.length === q.length ? 'Start recording' : 'Carry on', () => navigate(`#/record/${encodeURIComponent(entryId(first))}`))) : h('p', 'Everything here is recorded and checked. Thank you.')
    ),
    [...groups].map(([label, entries]) =>
      h('section.card',
        h('h2.section-title', label),
        h('ul.rec-list', entries.map((e) => {
          const st = entryStatus(e);
          return h('li', h('a.rec-row', { href: `#/record/${encodeURIComponent(entryId(e))}` },
            h(`span.dot.dot-${st}`, { 'aria-label': st === 'done' ? 'Done' : st === 'part' ? 'Started' : 'To do' }),
            h('span.rec-main', { lang: 'zh-HK' }, e.kind === 'item' ? e.item.hanzi || e.item.english : e.kind === 'dialogue' ? `Dialogue: ${e.dialogue.title}` : 'The six tones'),
            h('span.rec-sub', e.kind === 'item' ? e.item.english : ''),
            e.kind === 'item' && e.item.checkWithHer && st !== 'done' ? h('span.badge.badge-q', 'Question') : null
          ));
        }))
      )
    )
  );
}

export function renderRecord(main, { id }) {
  const q = queue();
  const idx = q.findIndex((e) => entryId(e) === id);
  const entry = idx >= 0 ? q[idx] : null;
  if (!entry) return navigate('#/');
  const existing = nativeRow(id) || { item_id: id };
  const takes = { natural: null, careful: null };
  const pitches = { natural: null, careful: null };
  const item = entry.kind === 'item' ? entry.item : null;
  const isCopper = item ? item.tier === 'copper' : entry.kind === 'tones';
  const nextEntry = q.slice(idx + 1).find((e) => entryStatus(e) !== 'done') || null;

  const header = h('header.page-head', h('a.back', { href: '#/' }, '‹ All recordings'));
  const body = h('section.card.record-card');

  // What to say.
  if (item) {
    add(body, 
      h('p.eyebrow', item.own ? `${learnerName()}'s word` : 'Phrase'),
      item.hanzi ? h('div.hanzi', { lang: 'zh-HK' }, item.hanzi) : h('p.meta', 'No characters yet: please add them below.'),
      item.jyutping ? jyutping(item.jyutping, { large: true }) : null,
      h('p.english', item.english),
      item.usageNote ? h('p.meta', item.usageNote) : null,
      item.checkWithHer ? h('div.question', h('strong', 'Question for you: '), item.checkWithHer) : null
    );
  } else if (entry.kind === 'dialogue') {
    add(body, 
      h('p.eyebrow', 'Dialogue'),
      h('h2', entry.dialogue.title),
      h('ol.lines', entry.dialogue.lines.map((l) => {
        const it = state.model.byId.get(l.item);
        return h('li', h('span.speaker', l.speaker), ' ', h('span', { lang: 'zh-HK' }, it ? it.hanzi : ''), it ? h('span.meta', ` ${it.english}`) : null);
      })),
      h('p.meta', 'Record the whole exchange at natural speed, as a real conversation. Family members are welcome to say their own lines.')
    );
  } else {
    add(body, 
      h('p.eyebrow', 'The six tones'),
      h('div.hanzi', { lang: 'zh-HK' }, '詩 史 試 時 市 是'),
      jyutping('si1 si2 si3 si4 si5 si6', { large: true }),
      h('p.meta', 'Slowly and clearly, one by one, with a short pause between each.')
    );
  }

  // Recorders.
  const recBlock = (kind, title, help) => {
    const status = h('p.meta');
    const playBtn = button('Play', async () => {
      try {
        const blob = takes[kind] || (existing[`audio_${kind}`] ? await audioBlob(existing[`audio_${kind}`]) : null);
        if (blob) await audio.play(blob);
      } catch (e) {
        toast("Couldn't play that recording.", { kind: 'error' });
      }
    }, { kind: 'ghost', iconName: 'play' });
    const refresh = () => {
      const has = takes[kind] || existing[`audio_${kind}`];
      playBtn.hidden = !has;
      status.textContent = takes[kind] ? 'New take ready. It saves when you press Save.' : existing[`audio_${kind}`] ? 'Saved. Record again to replace it.' : '';
    };
    refresh();
    return h('div.rec-block',
      h('h3', title),
      h('p.meta', help),
      h('div.rec-inline',
        recordButton({
          label: 'Tap to record',
          maxSeconds: entry.kind === 'dialogue' ? 120 : 20,
          onBlob: async (blob, pcm) => {
            takes[kind] = blob;
            pitches[kind] = pcm ? pitchSummary(pcm) : null;
            refresh();
            audio.play(blob);
          },
          onError: (e) => toast(micErrorText(e), { kind: 'error', ms: 6000 }),
        }),
        playBtn
      ),
      status
    );
  };
  const recorders = h('div.recorders',
    recBlock('natural', 'Natural speed', 'Exactly how you would say it at home, at your normal speed.'),
    isCopper && entry.kind !== 'dialogue' ? recBlock('careful', 'Clear', 'Once more, a little slower and clearer. Still natural, not robotic.') : null
  );

  // Wording.
  let approved = !!existing.approved;
  const correction = h('div.correction', { hidden: !(existing.hanzi_override || existing.jyutping_override || existing.english_override || existing.note) });
  const field = (name, label, value, ph) => h('label.field', h('span.field-label', label), h('input.input', { name, value: value || '', placeholder: ph || '', autocomplete: 'off', autocapitalize: 'off', lang: name === 'hanzi_override' ? 'zh-HK' : null }));
  const form = h('form');
  if (item) {
    add(correction, 
      field('hanzi_override', 'How you would write it', existing.hanzi_override, item.draft.hanzi),
      field('jyutping_override', 'Jyutping (if you know it)', existing.jyutping_override, item.draft.jyutping),
      field('english_override', 'Better English meaning', existing.english_override, item.draft.english)
    );
  }
  add(correction, h('label.field', h('span.field-label', `Note for ${learnerName()}`), h('textarea.input', { name: 'note', rows: 2, placeholder: 'e.g. My family says it like this; only to elders; sounds old-fashioned' }, existing.note || '')));
  const yes = h('button.toggle', { type: 'button', 'aria-pressed': String(approved), onclick: () => setApproved(true) }, item ? "Yes, that's how I'd say it" : 'Looks right');
  const change = h('button.toggle', { type: 'button', 'aria-pressed': 'false', onclick: () => { correction.hidden = false; setApproved(true); } }, 'I would say it differently');
  const setApproved = (v) => {
    approved = v;
    yes.setAttribute('aria-pressed', String(v && correction.hidden));
    change.setAttribute('aria-pressed', String(!correction.hidden));
  };
  setApproved(approved);
  add(form, h('div.wording', h('h3', 'Is this how you would say it?'), h('div.toggle-row', yes, change), correction));

  const saveBtn = button(nextEntry ? 'Save and next' : 'Save', null, { type: 'submit' });
  add(form, h('div.actions', saveBtn));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveBtn.disabled = true;
    saveBtn.querySelector('span').textContent = 'Saving…';
    try {
      const d = new FormData(form);
      const row = {
        item_id: id,
        approved,
        hanzi_override: clean(d.get('hanzi_override'), item && item.draft.hanzi),
        jyutping_override: clean(d.get('jyutping_override'), item && item.draft.jyutping),
        english_override: clean(d.get('english_override'), item && item.draft.english),
        note: (d.get('note') || '').trim() || null,
        audio_natural: existing.audio_natural || null,
        audio_careful: existing.audio_careful || null,
        pitch_natural: existing.pitch_natural || null,
        pitch_careful: existing.pitch_careful || null,
      };
      if (takes.natural) {
        row.audio_natural = await uploadAudio(id, 'natural', takes.natural);
        row.pitch_natural = pitches.natural;
      }
      if (takes.careful) {
        row.audio_careful = await uploadAudio(id, 'careful', takes.careful);
        row.pitch_careful = pitches.careful;
      }
      await saveNativeRow(row);
      toast('Saved');
      navigate(nextEntry ? `#/record/${encodeURIComponent(entryId(nextEntry))}` : '#/');
    } catch (err) {
      console.error(err);
      toast(`Not saved: ${err.message}`, { kind: 'error', ms: 6000 });
      saveBtn.disabled = false;
      saveBtn.querySelector('span').textContent = 'Try saving again';
    }
  });

  fill(main, header, body, h('section.card', recorders), h('section.card', form));
  return () => {
    audio.stop();
    audio.releaseMic();
    syncAll();
  };
}

/** Her pitch line, measured on her phone from the raw microphone signal and saved with the recording. */
function pitchSummary(pcm) {
  try {
    const a = analyse(pcm.samples, pcm.sampleRate);
    return a.hz.length ? { hz: a.hz.map((v) => Math.round(v * 10) / 10), median: Math.round(a.medianHz * 10) / 10 } : null;
  } catch (e) {
    console.error(e);
    return null;
  }
}

function clean(value, draft) {
  const v = (value || '').trim();
  return v && v !== (draft || '') ? v : null;
}
