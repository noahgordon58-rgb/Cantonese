// The Vocab section: its page and its practice session (0.4.0).
// Exercises: build the sentence, sentence patterns (built with different words), say it another
// way, same word in a new sentence, guess a word from context. Every answer screen lets you tap a
// word for its meaning and other sentences that use it.

import { h, button, icon, tierBar, fill, add, jyutping as jpView } from '../ui.js';
import { spellPhrase } from '../spelling.js';
import { glossKey } from '../content.js';
import * as sfx from '../sfx.js';
import * as audio from '../audio.js';
import { state, stateMap, bestMap, recordAnswer, logOnly, proposeOrder, openTopicIds, skillBars, updateBars, syncAll } from '../store.js';
import { VOCAB_SKILL, SKILL_LABELS } from '../srs.js';
import { buildVocabSession, targetsOf, checkOrder, resultFor, decoysFor, wordIndex, shuffle, isParticle, PATTERN_TOPIC, mainIntroduced } from '../vocab.js';
import { listenControls } from './exercises.js';
import { labeler } from '../labelview.js';
import { navigate } from '../router.js';

// ---- Page ------------------------------------------------------------------------

export function renderVocab(main) {
  const L = labeler();
  const bar = skillBars()[VOCAB_SKILL];
  const states = stateMap();
  const patterns = state.model.items.filter((i) => i.topicId === PATTERN_TOPIC && !i.retired && (i.examples || []).length);
  const metPatterns = patterns.filter((p) => states.has(`${p.id}|${VOCAB_SKILL}`));
  const waiting = [...state.orders.values()].some((r) => r.status === 'pending');
  const anyMet = mainIntroduced(states).size > 0;
  fill(main,
    h('header.page-head', h('h1', L('tab:vocab', 'Vocab'))),
    h('section.card.hero',
      h('h2', 'Build sentences'),
      h('p', 'Put the words in order from the English, learn the sentence patterns with different words, and pick up new words from the sentences around them.'),
      h('div.actions.actions-start', button(L('action:start', 'Start'), () => navigate('#/vocab/practice'))),
      anyMet ? null : h('p.meta', 'Sentences appear here once you have met them in Daily 15. The sentence patterns are open from the start.')
    ),
    h('section.card', h('h2.section-title', 'Your level'), tierBar(L('tab:vocab', 'Vocab'), bar, { english: 'Vocab' })),
    h('section.card',
      h('h2.section-title', 'Sentence patterns'),
      h('p.meta', 'Each one comes back with different words until it is second nature.'),
      h('ul.pattern-list', patterns.map((p) => h('li',
        h('span.pattern-focus', { lang: 'zh-HK' }, p.focusWord || p.hanzi),
        h('span.pattern-eg', { lang: 'zh-HK' }, p.hanzi),
        h('span.meta', metPatterns.includes(p) ? p.english : 'Not met yet')
      )))
    ),
    waiting ? h('p.meta.centre', `Some of the word orders you built are waiting for ${herName()} to check. They count as right once she approves them.`) : null
  );
}

function herName() {
  const n = state.members.find((m) => m.role === 'native');
  return n ? n.display_name : 'her';
}

// ---- Session ---------------------------------------------------------------------

export function renderVocabPractice(root) {
  const model = state.model;
  const before = bestMap();
  const tierBefore = skillBars()[VOCAB_SKILL].tier;
  const open = openTopicIds();
  const ordered = [...model.topics].sort((a, b) => a.order - b.order).filter((t) => t.status === 'detailed' && t.kind !== 'interface');
  const lastOpen = Math.max(...ordered.map((t, n) => (open.includes(t.id) ? n : -1)));
  const nextTopicIds = ordered.slice(lastOpen + 1, lastOpen + 2).map((t) => t.id);
  let steps = buildVocabSession(model, stateMap(), { now: Date.now(), topicIds: open, nextTopicIds });
  const index = wordIndex(model);
  let i = 0;
  let answered = 0;
  const requeued = new Set();
  const L = labeler();
  const stage = h('main.stage', { tabindex: '-1' });
  const closeBtn = h('button.icon-btn', { type: 'button', 'aria-label': 'End session', onclick: () => finish() }, icon('close'));
  const progress = h('div.time-fill');
  root.replaceChildren(h('div.session', h('header.session-head', closeBtn, h('span.session-title', L('tab:vocab', 'Vocab')), h('div.time-bar', { 'aria-hidden': 'true' }, progress)), stage));

  const record = (itemId, result, detail) => {
    recordAnswer(itemId, VOCAB_SKILL, result, detail);
    answered++;
  };

  function next() {
    audio.stop();
    progress.style.width = `${Math.min(100, (i / Math.max(1, steps.length)) * 100)}%`;
    if (i >= steps.length) return finish();
    const step = steps[i++];
    const item = model.byId.get(step.itemId);
    if (!item) return next();
    const card = h('section.card.exercise', { 'aria-live': 'polite' });
    stage.replaceChildren(card);
    stage.focus({ preventScroll: true });
    const done = (result, detail) => {
      if (result) {
        if (step.kind === 'context') logOnly(item.id, VOCAB_SKILL, result, detail);
        else record(item.id, result, detail);
        // A miss comes back once, a few steps later, with a different example if it's a pattern.
        if (result === 'again' && step.kind !== 'context' && !requeued.has(item.id)) {
          requeued.add(item.id);
          const ts = targetsOf(item);
          steps.splice(Math.min(steps.length, i + 3), 0, { kind: 'build', itemId: item.id, targetKey: ts[Math.floor(Math.random() * ts.length)].key, extra: true });
        }
      }
      next();
    };
    if (step.kind === 'build') {
      const target = targetsOf(item).find((t) => t.key === step.targetKey) || targetsOf(item)[0];
      return buildSentence(card, item, target, done, { isNew: step.isNew, index });
    }
    if (step.kind === 'another') return anotherWay(card, item, done, index);
    if (step.kind === 'sameword') return sameWord(card, item, step.word, done, index);
    if (step.kind === 'context') return guessFromContext(card, item, step.word, done, index);
    next();
  }

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    audio.stop();
    updateBars();
    syncAll();
    const bars = skillBars();
    const after = bestMap();
    const grew = [...after].some(([k, v]) => k.endsWith(`|${VOCAB_SKILL}`) && v > (before.get(k) || 0));
    if (bars[VOCAB_SKILL].tier !== tierBefore) sfx.tierUp();
    else if (answered) sfx.complete();
    stage.replaceChildren(h('section.card.summary',
      h('p.eyebrow', answered ? 'Session complete' : 'Nothing practised'),
      h('h2', answered ? 'Nicely done.' : steps.length ? 'See you next time.' : 'Nothing to build yet. Meet a few phrases in Daily 15 first.'),
      answered ? h('p.can-now', 'Every sentence you build makes the next one easier to say.') : null,
      grew ? h('div.summary-bars', tierBar(L('tab:vocab', 'Vocab'), bars[VOCAB_SKILL], { english: SKILL_LABELS[VOCAB_SKILL] })) : null,
      h('div.actions', button(L('action:done', 'Done'), () => navigate('#/vocab')))
    ));
    closeBtn.hidden = true;
  }

  if (!steps.length) return finish();
  next();
  return () => audio.stop();
}

// ---- Shared pieces ---------------------------------------------------------------

function tileButton(t, onclick, extraClass = '') {
  return h(`button.tile${extraClass}`, { type: 'button', onclick }, h('span.tile-hanzi', { lang: 'zh-HK' }, t.h), h('span.tile-jp', spellPhrase(t.j)));
}

function continueBtn(onclick) {
  const L = labeler();
  return button(L('action:continue', 'Continue'), onclick);
}

function jpOf(order, tiles) {
  const byH = new Map(tiles.map((t) => [t.h, t.j]));
  return order.map((w) => byH.get(w) || '').join(' ');
}

/** The sentence as tappable words: tap one for its meaning and other sentences that use it. */
export function wordBreakdown(tiles, index, exceptId) {
  const panel = h('div.word-pop', { hidden: true, 'aria-live': 'polite' });
  const row = h('div.tile-line.tile-read', tiles.map((t) => {
    const b = tileButton(t, () => {
      row.querySelectorAll('.tile').forEach((x) => x.classList.remove('picked'));
      b.classList.add('picked');
      showWord(panel, t, index, exceptId);
    });
    return b;
  }));
  return h('div.breakdown', h('p.meta', 'Tap a word for its meaning.'), row, panel);
}

function showWord(panel, t, index, exceptId) {
  const key = glossKey(state.model.glossary, t);
  const gloss = state.model.glossary[key];
  const others = (index.get(t.h) || []).filter((o) => o.id !== exceptId);
  const met = mainIntroduced(stateMap());
  const pick = [...others.filter((o) => met.has(o.id)), ...others.filter((o) => !met.has(o.id))].slice(0, 3);
  fill(panel,
    h('p.word-head', h('span.hanzi', { lang: 'zh-HK' }, t.h), ' ', h('span.jp', spellPhrase(t.j))),
    h('p', gloss || (isParticle(t.h) ? 'A sentence particle: it adds tone and feeling rather than meaning.' : 'No short meaning written for this word yet.')),
    state.model.glossaryNotes && state.model.glossaryNotes[key] ? h('p.note.note-her', h('strong', 'Her note: '), state.model.glossaryNotes[key]) : null,
    pick.length ? h('div.same-word',
      h('p.meta', 'Same word, other sentences:'),
      h('ul', pick.map((o) => h('li', h('span', { lang: 'zh-HK' }, o.hanzi), ' ', h('span.meta', o.english))))
    ) : null
  );
  panel.hidden = false;
}

function otherTilesPool(item) {
  return shuffle(state.model.items.filter((o) => o.id !== item.id && !o.retired && !o.iface && (o.tiles || []).length && o.topicId !== 'ui')).slice(0, 40);
}

// ---- Build the sentence --------------------------------------------------------------

function buildSentence(el, item, target, done, { isNew = false, index }) {
  const decoys = decoysFor(target, otherTilesPool(item)).map((t) => ({ ...t, decoy: true }));
  const bank = shuffle([...target.tiles.map((t) => ({ ...t, decoy: false })), ...decoys]).map((t, n) => ({ ...t, slot: n }));
  const chosen = [];
  const line = h('div.tile-line', { 'aria-label': 'Your sentence' });
  const pool = h('div.tile-bank', { 'aria-label': 'Words' });
  const checkBtn = button('Check', () => check(), { disabled: true });
  const out = h('div.result');
  let checked = false;
  const isPattern = item.topicId === PATTERN_TOPIC;
  const draw = () => {
    line.replaceChildren(...(chosen.length ? chosen.map((slot, n) => tileButton(bank[slot], () => {
      if (checked) return;
      chosen.splice(n, 1);
      draw();
    })) : [h('span.tile-hint', 'Tap the words in order. One or two of them don\'t belong.')]));
    pool.replaceChildren(...bank.map((t) => {
      const b = tileButton(t, () => {
        if (checked || chosen.includes(t.slot)) return;
        chosen.push(t.slot);
        draw();
      });
      if (chosen.includes(t.slot)) b.classList.add('used');
      return b;
    }));
    checkBtn.disabled = chosen.length < 2;
  };
  const check = () => {
    checked = true;
    const picks = chosen.map((slot) => bank[slot]);
    const res = checkOrder(picks, target, state.orders);
    line.querySelectorAll('.tile').forEach((b, n) => b.classList.add(res.marks[n] === 'decoy' ? 'decoy' : res.marks[n]));
    pool.hidden = true;
    checkBtn.remove();
    const words = picks.map((p) => p.h);
    if (res.verdict === 'new') proposeOrder(target, words);
    const result = resultFor(res.verdict);
    if (result === 'good') sfx.good();
    else if (result === 'close') sfx.close();
    const unused = target.tiles.filter((t) => !words.includes(t.h));
    const her = herName();
    const verdictText = {
      right: 'Right.',
      new: `A different order. It isn't on the list yet, so it's saved for ${her} to check. Not marked wrong.`,
      pending: `This order is already waiting for ${her} to check. Not marked wrong.`,
      rejected: `${her} says this order doesn't sound natural.`,
      wrong: picks.some((p) => p.decoy) ? 'Not quite: the words marked with a line don\'t belong in this sentence.' : 'Not quite.',
    }[res.verdict];
    const others = res.verdict === 'right' ? res.alsoRight : [];
    // Her fix for an order she said isn't natural: how she would say it, and why.
    const decision = res.verdict === 'rejected' ? state.orders.get(`${target.key}|${words.join(' ')}`) : null;
    add(out,
      h('p.verdict', verdictText),
      decision && (decision.fix_text || decision.note)
        ? h('p.note.note-her', h('strong', `${her}'s fix: `), decision.fix_text ? h('span', { lang: 'zh-HK' }, decision.fix_text) : null, decision.note ? ` ${decision.note}` : null)
        : null,
      res.verdict === 'wrong' && unused.length ? h('p.meta', `Missing: ${unused.map((t) => t.h).join(' ')}`) : null,
      res.verdict === 'right' ? null : h('div', h('p.meta', res.verdict === 'wrong' || res.verdict === 'rejected' ? 'A right way to say it:' : 'The listed way:'), h('div.tile-line.tile-answer', res.nearest.map((w) => tileButton({ h: w, j: jpOf([w], target.tiles) }, null)))),
      others.length ? h('div.also-right', h('p.meta', 'Also right:'), others.map((o) => h('p', { lang: 'zh-HK' }, o.join(''), ' ', h('span.meta', jpOf(o, target.tiles))))) : null,
      h('p.english', target.english),
      isPattern ? h('p.note', item.usageNote) : null,
      target.key === item.id ? listenControls(item) : null,
      wordBreakdown(target.tiles, index, item.id),
      h('div.actions', continueBtn(() => done(result, { format: 'build', target: target.key, order: words.join(' '), verdict: res.verdict })))
    );
  };
  draw();
  add(el,
    h('p.eyebrow', isPattern ? `Pattern: ${item.focusWord || ''}` : isNew ? 'New sentence to build' : 'Build the sentence'),
    h('p.prompt', target.english),
    line, pool, h('div.actions', checkBtn), out
  );
}

// ---- Say it another way ----------------------------------------------------------------

function anotherWay(el, item, done, index) {
  const right = item.otherWays[0];
  const wrong = shuffle(state.model.items.filter((o) => o.id !== item.id && o.topicId === item.topicId && o.hanzi && o.english !== item.english)).slice(0, 2)
    .map((o) => ({ hanzi: o.hanzi, jyutping: o.jyutping }));
  const options = shuffle([right, ...wrong]);
  const list = h('div.options');
  const out = h('div.result');
  let answered = false;
  for (const opt of options) {
    add(list, h('button.option', {
      type: 'button',
      onclick: (e) => {
        if (answered) return;
        answered = true;
        const ok = opt === right;
        e.currentTarget.classList.add(ok ? 'right' : 'wrong');
        if (!ok) [...list.children][options.indexOf(right)].classList.add('right');
        if (ok) sfx.good();
        add(out,
          h('p.verdict', ok ? 'Yes, both say the same thing.' : 'Not that one.'),
          h('p', h('span', { lang: 'zh-HK' }, item.hanzi), ' = ', h('span', { lang: 'zh-HK' }, right.hanzi), ' ', h('span.meta', spellPhrase(right.jyutping))),
          item.tiles && item.tiles.length ? wordBreakdown(item.tiles, index, item.id) : null,
          h('div.actions', continueBtn(() => done(ok ? 'good' : 'again', { format: 'another', chose: opt.hanzi })))
        );
      },
    }, h('span', { lang: 'zh-HK' }, opt.hanzi), h('span.meta', ` ${spellPhrase(opt.jyutping)}`)));
  }
  add(el,
    h('p.eyebrow', 'Say it another way'),
    h('p.prompt', { lang: 'zh-HK' }, item.hanzi),
    item.jyutping ? jpView(item.jyutping) : null,
    h('p.english', item.english),
    h('p.prompt-small', 'Which of these also says it?'),
    list, out
  );
}

// ---- Same word, new sentence ------------------------------------------------------------

function sentenceWithWord(item, word) {
  return h('p.prompt.sentence', { lang: 'zh-HK' }, (item.tiles || []).map((t) => (t.h === word ? h('mark', t.h) : t.h)));
}

function meaningChoice(el, item, done, { eyebrow, prompt, index, detail }) {
  const distract = shuffle(state.model.items.filter((o) => o.id !== item.id && !o.iface && o.topicId !== 'ui' && o.english !== item.english)).slice(0, 2);
  const options = shuffle([item, ...distract]);
  const list = h('div.options');
  const out = h('div.result');
  let answered = false;
  for (const opt of options) {
    add(list, h('button.option', {
      type: 'button',
      onclick: (e) => {
        if (answered) return;
        answered = true;
        const ok = opt.id === item.id;
        e.currentTarget.classList.add(ok ? 'right' : 'wrong');
        if (!ok) [...list.children][options.indexOf(item)].classList.add('right');
        if (ok) sfx.good();
        add(out,
          h('p.verdict', ok ? 'Right.' : 'Not quite.'),
          item.jyutping ? jpView(item.jyutping) : null,
          wordBreakdown(item.tiles, index, item.id),
          h('div.actions', continueBtn(() => done(ok ? 'good' : 'again', detail)))
        );
      },
    }, opt.english));
  }
  add(el, h('p.eyebrow', eyebrow), prompt, h('p.prompt-small', 'What does it mean?'), list, out);
}

function sameWord(el, item, word, done, index) {
  const gloss = state.model.glossary[word];
  meaningChoice(el, item, done, {
    eyebrow: 'Same word, new sentence',
    prompt: h('div', sentenceWithWord(item, word), h('p.meta', `You know ${word}${gloss ? ` (${gloss})` : ''}. Here it is somewhere else.`)),
    index,
    detail: { format: 'sameword', word },
  });
}

function guessFromContext(el, item, word, done, index) {
  meaningChoice(el, item, done, {
    eyebrow: 'Guess from context',
    prompt: h('div', sentenceWithWord(item, word), h('p.meta', `You haven't met ${word} yet. The rest of the sentence should give it away.`)),
    index,
    detail: { format: 'context', word },
  });
}

