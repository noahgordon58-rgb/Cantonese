// Runs a practice session: Daily 15, two minutes, or targeted practice by skill or topic.

import { h, button, icon, tierBar as tierBarView, add } from '../ui.js';
import * as ex from './exercises.js';
import * as audio from '../audio.js';
import * as sfx from '../sfx.js';
import { state, stateMap, bestMap, recordAnswer, recordCardAnswer, recordKnown, markLearnt, openTopicIds, skillBars, updateBars, syncAll } from '../store.js';
import { buildSession, pickFinisher, FOCUSES } from '../session.js';
import { canNowLines, TIER_ORDER } from '../progress.js';
import { SKILL_LABELS } from '../srs.js';
import { chooseListeningFormat } from '../formats.js';
import { labeler } from '../labelview.js';
import { navigate } from '../router.js';

// Daily 15 is always Mix. Practice by skill, topic or focus can take any focus.
const MODES = {
  daily: { minutes: 15, maxNew: 5, title: 'Daily 15' },
  short: { minutes: 2, maxNew: 0, title: 'Two minutes' },
  skill: { minutes: 15, maxNew: 3, title: 'Practice' },
  topic: { minutes: 15, maxNew: 5, title: 'Practice' },
  focus: { minutes: 15, maxNew: 5, title: 'Practice' },
};

const FOCUS_EN = { recap: 'Recap', mix: 'Mix', new: 'New', struggling: 'Struggling' };
const EMPTY = {
  recap: 'Nothing to recap here yet. Phrases appear here once you have met them.',
  new: "Nothing new here right now. You've met every phrase that's open.",
  struggling: 'Nothing is giving you trouble here at the moment.',
  mix: 'Nothing to practise here yet.',
};

export function renderPractice(root, params) {
  const mode = MODES[params.mode] ? params.mode : 'daily';
  const cfg = MODES[mode];
  const focus = mode === 'daily' || !FOCUSES.includes(params.focus) ? 'mix' : params.focus;
  const model = state.model;
  const topics = params.topic ? [params.topic] : openTopicIds();
  const skills = params.skill ? [params.skill] : null;
  const before = bestMap();
  const tiersBefore = Object.fromEntries(Object.entries(skillBars()).map(([s, b]) => [s, b.tier]));
  let steps = buildSession(model, stateMap(), before, {
    now: Date.now(),
    skills,
    topicIds: topics,
    includeOwn: !params.topic || params.topic === 'own',
    maxNew: cfg.maxNew,
    balance: mode !== 'short',
    focus: mode === 'short' ? 'recap' : focus,
  });
  if (params.topic === 'own') steps = steps.filter((s) => model.byId.get(s.itemId).own);

  const initialSteps = steps.length;
  const started = Date.now();
  const limitMs = cfg.minutes * 60 * 1000;
  const used = new Set();
  const requeued = new Set();
  let index = 0;
  let finisherDone = false;
  let answered = 0;

  const timeFill = h('div.time-fill');
  const stage = h('main.stage', { tabindex: '-1' });
  const closeBtn = h('button.icon-btn', { type: 'button', 'aria-label': 'End session', onclick: () => finish() }, icon('close'));
  const L = labeler();
  const topicTitle = params.topic && (model.topics.find((t) => t.id === params.topic) || {}).title;
  const parts = [];
  if (params.topic && params.topic !== 'own') parts.push(L(`topic:${params.topic}`, topicTitle || 'Topic'));
  if (params.topic === 'own') parts.push('Your words');
  if (params.skill) parts.push(L(`skill:${params.skill}`, SKILL_LABELS[params.skill]));
  if (mode !== 'daily' && mode !== 'short' && focus !== 'mix') parts.push(L(`focus:${focus}`, FOCUS_EN[focus]));
  const label = parts.length ? parts.flatMap((p, n) => (n ? [' · ', p] : [p])) : [cfg.title];
  root.replaceChildren(
    h('div.session', h('header.session-head', closeBtn, h('span.session-title', label), h('div.time-bar', { 'aria-hidden': 'true' }, timeFill)), stage)
  );
  const timer = setInterval(() => {
    timeFill.style.width = `${Math.min(100, ((Date.now() - started) / limitMs) * 100)}%`;
  }, 1000);

  // Wrong answers come from the same topic first (phrases that could plausibly be confused),
  // then from other phrases already met.
  const distractorsFor = (item) => {
    const met = new Set([...bestMap().keys()].map((k) => k.split('|')[0]));
    const ok = (i) => i.id !== item.id && !i.retired && i.english !== item.english;
    const shuffle = (a) => a.sort(() => Math.random() - 0.5);
    const sameTopic = shuffle(model.items.filter((i) => ok(i) && i.topicId === item.topicId));
    const others = shuffle(model.items.filter((i) => ok(i) && i.topicId !== item.topicId && met.has(i.id)));
    return [...sameTopic, ...others];
  };

  let wrapping = false;
  function next() {
    audio.stop();
    const timeUp = Date.now() - started >= limitMs;
    // Out of time: still recheck the new items from this session before finishing.
    if (timeUp && !wrapping) {
      wrapping = true;
      steps = steps.slice(index).filter((st) => st.recheck);
      index = 0;
    }
    if (index >= steps.length) {
      if (!finisherDone && answered > 0) {
        finisherDone = true;
        const fin = pickFinisher(model, stateMap(), bestMap(), used);
        if (fin && (!skills || skills.includes(fin.skill))) return show(fin);
      }
      return finish();
    }
    const step = steps[index++];
    // Skip steps whose skill isn't available any more (e.g. no audio after all).
    const item = model.byId.get(step.itemId);
    if (!item || (step.skill === 'listening' && !item.audioNatural)) return next();
    show(step);
  }

  function show(step) {
    const item = model.byId.get(step.itemId);
    used.add(item.id);
    // First meeting with a phrase: it shows on her side under "New today" (0.6.0).
    if (step.kind === 'intro' || step.isNew) markLearnt(item.id);
    const card = h('section.card.exercise', { 'aria-live': 'polite' });
    stage.replaceChildren(card);
    stage.focus({ preventScroll: true });
    const done = (result, detail) => {
      if (result) {
        if (step.card) recordCardAnswer(item.id, step.skill, result, detail);
        else recordAnswer(item.id, step.skill, result, detail);
        answered++;
        // A miss comes back once, a few steps later.
        const k = `${item.id}|${step.skill}`;
        if (result === 'again' && !requeued.has(k)) {
          requeued.add(k);
          steps.splice(Math.min(steps.length, index + 4), 0, { kind: 'exercise', itemId: item.id, skill: step.skill, card: !!step.card, extra: true });
        }
      }
      next();
    };
    if (step.kind === 'intro') return ex.intro(card, item, done);
    if (step.kind === 'known') {
      return ex.knownCheck(card, item, (yes) => {
        recordKnown(item.id, yes);
        answered++;
        // Not known any more: show it again now, then practise saying it a few steps later.
        if (!yes) steps.splice(index, 0, { kind: 'intro', itemId: item.id }, { kind: 'exercise', itemId: item.id, skill: 'speaking', card: true, extra: true });
        next();
      });
    }
    if (step.finisher) add(card, h('p.eyebrow.finisher', 'One to finish on'));
    switch (step.skill) {
      case 'listening': {
        // Finishers stay on the easiest format: sessions end on a win.
        const st = stateMap().get(`${item.id}|listening`);
        const format = step.finisher || step.isNew ? 'choice' : chooseListeningFormat(st ? st.stage : 0, item);
        return ex.listening(card, item, done, { distractors: distractorsFor(item), format });
      }
      case 'speaking':
        return ex.speaking(card, item, done);
      case 'typing':
        return ex.typing(card, item, done);
      case 'reading':
        return ex.reading(card, item, done);
      case 'writing':
        return ex.writing(card, item, done);
      default:
        return next();
    }
  }

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    audio.stop();
    audio.releaseMic();
    updateBars();
    syncAll();
    const after = bestMap();
    const lines = answered ? canNowLines(model, before, after, topics) : [];
    const bars = skillBars();
    const tieredUp = Object.keys(bars).filter((s) => TIER_ORDER.indexOf(bars[s].tier) > TIER_ORDER.indexOf(tiersBefore[s]));
    if (tieredUp.length) sfx.tierUp();
    else if (answered) sfx.complete();
    const changedSkills = Object.keys(bars).filter((s) => [...after].some(([k, v]) => k.endsWith(`|${s}`) && v > (before.get(k) || 0)));
    stage.replaceChildren(
      h('section.card.summary',
        h('p.eyebrow', answered ? 'Session complete' : 'Nothing practised'),
        answered ? h('h2', 'Nicely done.') : h('h2', initialSteps ? 'See you next time.' : EMPTY[mode === 'short' ? 'recap' : focus]),
        lines.map((l) => h('p.can-now', l)),
        changedSkills.length ? h('div.summary-bars', changedSkills.map((s) => tierBarView(L(`skill:${s}`, SKILL_LABELS[s]), bars[s], { english: SKILL_LABELS[s] }))) : null,
        h('div.actions', button(L('action:done', 'Done'), () => navigate(params.topic ? `#/topic/${params.topic}` : '#/')))
      )
    );
    closeBtn.hidden = true;
  }

  if (!steps.length) {
    return finish();
  }
  next();
  return () => {
    clearInterval(timer);
    audio.stop();
    audio.releaseMic();
  };
}
