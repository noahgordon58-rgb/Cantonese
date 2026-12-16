// Learner screens: Today, Topics, a topic, Your words, You.

import { h, button, tierBar, jyutping, draftBadge, toast, fill, add } from '../ui.js';
import { state, skillBars, openTopicIds, topicBar, ownWordsBar, bestMap, exportAll, pendingCount, syncAll, setSoundalike, editOwnWord } from '../store.js';
import { SKILLS, SKILL_LABELS } from '../srs.js';
import { OWN_TOPIC_ID } from '../content.js';
import { navigate } from '../router.js';
import { listenControls } from './exercises.js';
import { renderImport } from './import.js';
import { signOut } from '../api.js';
import * as sfx from '../sfx.js';

function greeting() {
  const hr = new Date().getHours();
  return hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
}

export function renderToday(main) {
  const bars = skillBars();
  const best = bestMap();
  const anySpoken = [...best].some(([k, v]) => k.endsWith('|speaking') && v >= 1);
  const anyRead = [...best].some(([k, v]) => k.endsWith('|reading') && v >= 1);
  const anyAudio = state.model.items.some((i) => i.audioNatural);
  const lockNote = {
    listening: anyAudio ? null : 'Starts once she records her first phrases.',
    reading: anySpoken ? null : 'Opens for each phrase once you can say it.',
    typing: anySpoken ? null : 'Opens for each phrase once you can say it.',
    writing: anyRead ? null : 'Opens for each phrase once you can read it.',
  };
  const name = state.member ? state.member.display_name : '';
  fill(main, 
    h('header.page-head', h('p.eyebrow', `${greeting()}${name ? `, ${name}` : ''}`), h('h1', 'Today')),
    h('section.card.hero',
      h('h2', 'Daily 15'),
      h('p', 'A mix of what is due, what is shaky, and a few new phrases.'),
      h('div.actions.actions-start',
        button('Start', () => navigate('#/practice?mode=daily')),
        button('Just two minutes', () => navigate('#/practice?mode=short'), { kind: 'secondary' })
      )
    ),
    h('section.card',
      h('h2.section-title', 'Your level'),
      SKILLS.map((s) => tierBar(SKILL_LABELS[s], bars[s], { locked: lockNote[s] }))
    ),
    h('section.card',
      h('h2.section-title', 'Practise one thing'),
      h('div.chip-row',
        SKILLS.map((s) =>
          h('button.chip', { type: 'button', disabled: !!lockNote[s], onclick: () => navigate(`#/practice?mode=skill&skill=${s}`) }, SKILL_LABELS[s])
        )
      )
    )
  );
}

export function renderTopics(main) {
  const open = openTopicIds();
  const topics = state.model.topics.filter((t) => open.includes(t.id));
  const own = state.model.items.filter((i) => i.own && !i.retired);
  fill(main, 
    h('header.page-head', h('h1', 'Topics')),
    topics.map((t) =>
      h('a.card.topic-card', { href: `#/topic/${t.id}` },
        h('h2', t.title),
        h('p.meta', t.canDo[0] || ''),
        h('div.bar', h(`div.bar-fill.tier-${t.tier}`, { style: { width: `${topicBar(t.id)}%` } }))
      )
    ),
    own.length
      ? h('a.card.topic-card', { href: `#/topic/${OWN_TOPIC_ID}` },
          h('h2', 'Your words'),
          h('p.meta', 'The words you already know, kept fresh.'),
          h('div.bar', h('div.bar-fill.tier-copper', { style: { width: `${ownWordsBar()}%` } }))
        )
      : null,
    h('p.meta.centre', 'New topics appear here as you reach them.')
  );
}

export function renderTopic(main, { id }) {
  const isOwn = id === OWN_TOPIC_ID;
  const topic = state.model.topics.find((t) => t.id === id);
  if (!isOwn && (!topic || !openTopicIds().includes(id))) return navigate('#/topics');
  const best = bestMap();
  const items = isOwn ? state.model.items.filter((i) => i.own && !i.retired) : topic.itemIds.map((x) => state.model.byId.get(x)).filter(Boolean);
  const seen = items.filter((i) => best.has(`${i.id}|speaking`) || best.has(`${i.id}|listening`));
  fill(main, 
    h('header.page-head', h('a.back', { href: '#/topics' }, '‹ Topics'), h('h1', isOwn ? 'Your words' : topic.title)),
    !isOwn ? h('section.card', h('h2.section-title', 'What this topic gives you'), h('ul.can-do', topic.canDo.map((c) => h('li', c)))) : null,
    !isOwn && topic.dialogues.some((d) => d.native && d.native.audio_natural)
      ? h('section.card', h('h2.section-title', 'Dialogues'),
          topic.dialogues.filter((d) => d.native && d.native.audio_natural).map((d) =>
            h('div.dialogue', h('h3', d.title), listenControls({ audioNatural: d.native.audio_natural }),
              h('ol.lines', d.lines.map((l) => {
                const it = state.model.byId.get(l.item);
                return h('li', h('span.speaker', l.speaker), it ? ` ${it.hanzi} — ${it.english}` : '');
              }))
            )
          )
        )
      : null,
    h('div.actions.actions-start', button('Practise this topic', () => navigate(`#/practice?mode=topic&topic=${id}`))),
    h('section.card',
      h('h2.section-title', seen.length ? 'Phrases you have met' : 'You have not met these phrases yet'),
      seen.length ? h('ul.item-list', seen.map((i) => itemRow(i))) : h('p.meta', 'Start a session and they will appear here.')
    )
  );
}

function itemRow(item) {
  const details = h('div.item-details', { hidden: true });
  const row = h('li.item-row',
    h('button.item-summary', {
      type: 'button',
      onclick: () => {
        details.hidden = !details.hidden;
        if (!details.hidden && !details.childElementCount) fillDetails();
      },
    }, h('span.item-hanzi', { lang: 'zh-HK' }, item.hanzi || '—'), h('span.item-en', item.english)),
    details
  );
  function fillDetails() {
    const sa = h('input.input', { type: 'text', value: state.notes.get(item.id) || '', placeholder: 'Your sound-alike', 'aria-label': 'Your sound-alike' });
    sa.addEventListener('change', () => {
      setSoundalike(item.id, sa.value);
      toast('Saved');
    });
    add(details, 
      item.jyutping ? jyutping(item.jyutping) : null,
      item.usageNote ? h('p.meta', item.usageNote) : null,
      draftBadge(item),
      listenControls(item),
      h('label.field', h('span.field-label', 'Your sound-alike'), sa),
      item.own ? ownWordEditor(item) : null
    );
  }
  return row;
}

function ownWordEditor(item) {
  const row = state.ownRows.find((r) => r.id === item.id) || {};
  const f = (name, label, value) => h('label.field', h('span.field-label', label), h('input.input', { name, value: value || '', autocomplete: 'off', autocapitalize: 'off' }));
  const form = h('form.own-edit', {
    onsubmit: async (e) => {
      e.preventDefault();
      const d = new FormData(form);
      try {
        await editOwnWord(item.id, { hanzi: d.get('hanzi') || null, jyutping: d.get('jyutping') || null, english: d.get('english') });
        toast('Saved');
      } catch (err) {
        toast(err.message, { kind: 'error' });
      }
    },
  }, f('english', 'English', row.english), f('hanzi', 'Characters', row.hanzi), f('jyutping', 'Jyutping', row.jyutping), h('div.actions', button('Save word', null, { kind: 'secondary', type: 'submit' }),
    button('Retire word', async () => {
      try {
        await editOwnWord(item.id, { retired: true });
        toast('Retired. Its history is kept.');
      } catch (err) {
        toast(err.message, { kind: 'error' });
      }
    }, { kind: 'link' })));
  return form;
}

export function renderWords(main) {
  const own = state.model.items.filter((i) => i.own && !i.retired);
  const search = h('input.input', { type: 'search', placeholder: 'Search your words', 'aria-label': 'Search your words' });
  const list = h('ul.item-list');
  const showHits = () => {
    const q = search.value.trim().toLowerCase();
    const hits = own.filter((i) => !q || [i.english, i.hanzi, i.jyutping, state.notes.get(i.id)].some((v) => v && v.toLowerCase().includes(q)));
    list.replaceChildren(...hits.slice(0, 200).map(itemRow));
  };
  search.addEventListener('input', showHits);
  showHits();
  const importArea = h('div');
  const unchecked = state.ownRows.filter((r) => r.source === 'import' && !r.retired);
  fill(main, 
    h('header.page-head', h('h1', 'Your words')),
    unchecked.length
      ? h('section.card.hero',
          h('h2', 'Check your sound-alikes'),
          h('p', 'Some imported words were read from photos of your notes. Go through them one at a time and confirm or fix how you spell each one.'),
          h('div.actions.actions-start', button('Start checking', () => navigate('#/words/check')))
        )
      : null,
    h('section.card',
      h('p', 'Words you already know, with your own sound-alikes. They join your reviews straight away; she can record and check them from her side.'),
      h('div.actions.actions-start', button('Add or import words', () => {
        importArea.replaceChildren();
        renderImport(importArea, () => renderWords(main));
      }, { kind: 'secondary' }))
    ),
    importArea,
    own.length ? h('section.card', search, list) : null
  );
}

/** One imported word at a time: confirm the sound-alike as read from the photo, or type your own. */
export function renderCheck(main) {
  const queue = state.ownRows.filter((r) => r.source === 'import' && !r.retired);
  let i = 0;
  const card = h('section.card.exercise');
  fill(main, h('header.page-head', h('a.back', { href: '#/words' }, '‹ Your words'), h('h1', 'Check your sound-alikes')), card);

  const show = () => {
    const row = queue[i];
    if (!row) {
      fill(card, h('h2', 'All checked.'), h('p', 'Thank you. These words are now in your reviews.'), h('div.actions', button('Done', () => navigate('#/words'))));
      return;
    }
    const current = state.notes.get(row.id) || '';
    const input = h('input.input', { type: 'text', value: current, placeholder: 'How you say it', 'aria-label': 'Your sound-alike', autocomplete: 'off', autocapitalize: 'off' });
    const save = async (soundalike) => {
      try {
        if (soundalike !== current) setSoundalike(row.id, soundalike);
        await editOwnWord(row.id, { source: 'import-checked' });
        i++;
        show();
      } catch (err) {
        toast(err.message, { kind: 'error' });
      }
    };
    const fixArea = h('form', {
      hidden: true,
      onsubmit: (e) => {
        e.preventDefault();
        if (input.value.trim()) save(input.value.trim());
      },
    }, h('label.field', h('span.field-label', 'Write how you actually say it'), input), h('div.actions', button('Save', null, { type: 'submit' })));
    fill(card,
      h('p.eyebrow', 'Imported word'),
      h('p.prompt', row.english),
      h('p.soundalike-big', current || '(no sound-alike)'),
      row.hanzi ? h('p.meta', { lang: 'zh-HK' }, `${row.hanzi}  ·  ${row.jyutping || ''}`) : null,
      row.note ? h('p.note', row.note) : null,
      h('p.prompt-small', 'Is this how you spell it?'),
      h('div.actions',
        button('No, let me write it', () => {
          fixArea.hidden = false;
          input.focus();
          input.select();
        }, { kind: 'secondary' }),
        button("Yes, that's how I spell it", () => save(current))
      ),
      fixArea
    );
  };
  show();
}

function feedbackSettings() {
  const toggle = (label, isOn, set, after) => {
    const b = h('button.toggle', { type: 'button', 'aria-pressed': String(isOn()) }, label);
    b.addEventListener('click', () => {
      set(!isOn());
      b.setAttribute('aria-pressed', String(isOn()));
      if (after && isOn()) after();
    });
    return b;
  };
  return h('section.card',
    h('h2.section-title', 'Sounds'),
    h('p.meta', 'Soft sounds when you tap, get something right or finish a session. They never play over her recordings.'),
    h('div.toggle-row',
      toggle('Sounds', sfx.soundOn, sfx.setSound, sfx.good),
      navigator.vibrate ? toggle('Vibration', sfx.vibrateOn, sfx.setVibrate, () => navigator.vibrate(15)) : null
    )
  );
}

export function renderYou(main) {
  const status = h('p.meta');
  const refresh = () => {
    const pending = pendingCount();
    status.textContent = !state.online
      ? 'Offline. Your answers are saved on this phone and will sync when you reconnect.'
      : state.syncError
        ? `Last sync failed: ${state.syncError}. Your answers are safe on this phone.`
        : pending
          ? 'Saving your latest answers…'
          : `All progress saved${state.lastSync ? ` (synced ${state.lastSync.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })})` : ''}.`;
  };
  refresh();
  fill(main, 
    h('header.page-head', h('h1', 'You')),
    h('section.card',
      h('p', h('strong', state.member ? state.member.display_name : ''), ` · ${state.user.email}`),
      status,
      h('div.actions.actions-start',
        button('Sync now', async () => {
          await syncAll();
          refresh();
        }, { kind: 'secondary' }),
        button('Download a backup', async () => {
          const data = await exportAll();
          const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
          const a = h('a', { href: URL.createObjectURL(blob), download: `cantonese-progress-${new Date().toISOString().slice(0, 10)}.json` });
          document.body.append(a);
          a.click();
          a.remove();
        }, { kind: 'secondary' })
      )
    ),
    feedbackSettings(),
    h('section.card',
      h('h2.section-title', 'How progress works'),
      h('p.meta', 'Each skill has its own bar. A phrase counts fully once you have remembered it across about a month. Your bars never go down: a slip brings a phrase back sooner but never takes progress away.')
    ),
    h('section.card', h('div.actions.actions-start', button('Sign out', async () => {
      await signOut();
      location.reload();
    }, { kind: 'link' })), h('p.meta', `Version ${window.APP_VERSION || ''}`))
  );
}
