// Runs a practice session: Daily 15, two minutes, or targeted practice by skill or topic.

import { h, button, icon, tierBar as tierBarView, add } from '../ui.js';
import * as ex from './exercises.js';
import * as audio from '../audio.js';
import * as sfx from '../sfx.js';
import { state, stateMap, bestMap, recordAnswer, openTopicIds, skillBars, updateBars, syncAll } from '../store.js';
import { buildSession, pickFinisher } from '../session.js';
import { canNowLines } from '../progress.js';
import { SKILL_LABELS } from '../srs.js';
import { navigate } from '../router.js';

const MODES = {
  daily: { minutes: 15, maxNew: 5, title: 'Daily 15' },
  short: { minutes: 2, maxNew: 0, title: 'Two minutes' },
  skill: { minutes: 15, maxNew: 3, title: 'Practice' },
  topic: { minutes: 15, maxNew: 5, title: 'Practice' },
};

export function renderPractice(root, params) {
  const mode = MODES[params.mode] ? params.mode : 'daily';
  const cfg = MODES[mode];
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
  });
  if (params.topic === 'own') steps = steps.filter((s) => model.byId.get(s.itemId).own);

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
  const label = params.skill ? `${SKILL_LABELS[params.skill]} practice` : params.topic ? 'Topic practice' : cfg.title;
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

  function next() {
    audio.stop();
    const timeUp = Date.now() - started >= limitMs;
    if (timeUp || index >= steps.length) {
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
    const card = h('section.card.exercise', { 'aria-live': 'polite' });
    stage.replaceChildren(card);
    stage.focus({ preventScroll: true });
    const done = (result, detail) => {
      if (result) {
        recordAnswer(item.id, step.skill, result, detail);
        answered++;
        // A miss comes back once, a few steps later.
        const k = `${item.id}|${step.skill}`;
        if (result === 'again' && !requeued.has(k)) {
          requeued.add(k);
          steps.splice(Math.min(steps.length, index + 4), 0, { kind: 'exercise', itemId: item.id, skill: step.skill, extra: true });
        }
      }
      next();
    };
    if (step.kind === 'intro') return ex.intro(card, item, done);
    if (step.finisher) add(card, h('p.eyebrow.finisher', 'One to finish on'));
    switch (step.skill) {
      case 'listening':
        return ex.listening(card, item, done, { distractors: distractorsFor(item) });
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
    const TIER_ORDER = ['copper', 'bronze', 'silver', 'gold', 'platinum'];
    const tieredUp = Object.keys(bars).filter((s) => TIER_ORDER.indexOf(bars[s].tier) > TIER_ORDER.indexOf(tiersBefore[s]));
    if (tieredUp.length) sfx.tierUp();
    else if (answered) sfx.complete();
    const changedSkills = Object.keys(bars).filter((s) => [...after].some(([k, v]) => k.endsWith(`|${s}`) && v > (before.get(k) || 0)));
    stage.replaceChildren(
      h('section.card.summary',
        h('p.eyebrow', answered ? 'Session complete' : 'Nothing practised'),
        answered ? h('h2', 'Nicely done.') : h('h2', steps.length ? 'See you next time.' : 'Nothing to practise here yet.'),
        lines.map((l) => h('p.can-now', l)),
        changedSkills.length ? h('div.summary-bars', changedSkills.map((s) => tierBarView(SKILL_LABELS[s], bars[s]))) : null,
        h('div.actions', button('Done', () => navigate('#/')))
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
