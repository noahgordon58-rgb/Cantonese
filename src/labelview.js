// Renders interface labels (see labels.js) and the long-press that shows the English.

import { h } from './ui.js';
import { state, bestMap } from './store.js';
import { labelIndex, labelText } from './labels.js';
import { spellPhrase } from './spelling.js';

let cache = { model: null, index: null };

/**
 * Returns L(key, english?) -> element for this render. Call once per screen render, so the
 * learner's progress is read once.
 */
export function labeler() {
  if (cache.model !== state.model) cache = { model: state.model, index: labelIndex(state.model) };
  const best = bestMap();
  const learner = state.member && state.member.role === 'learner';
  return (key, english) => {
    const t = learner ? labelText(key, english, cache.index, best) : labelText(key, english, new Map(), best);
    if (t.form === 'en') return h('span.ui-label', t.text);
    return h(`span.ui-label.ui-${t.form}`, { 'data-en': t.english, lang: t.form === 'zh' ? 'zh-HK' : 'yue-Latn' },
      h('span', { 'aria-hidden': 'true' }, t.form === 'jp' ? spellPhrase(t.text) : t.text),
      h('span.sr-only', t.english)
    );
  };
}

/** Long-press (or right-click) on a Cantonese label shows its English, without pressing the button. */
export function installLongPress() {
  let timer = 0;
  let fired = false;
  let startX = 0;
  let startY = 0;
  let bubble = null;
  const hide = () => {
    if (bubble) bubble.remove();
    bubble = null;
  };
  const show = (el) => {
    hide();
    const r = el.getBoundingClientRect();
    bubble = h('div.label-bubble', { role: 'status' }, el.getAttribute('data-en'));
    document.body.append(bubble);
    const bw = bubble.offsetWidth;
    bubble.style.left = `${Math.max(8, Math.min(window.innerWidth - bw - 8, r.left + r.width / 2 - bw / 2))}px`;
    bubble.style.top = `${Math.max(8, r.top - bubble.offsetHeight - 8 + window.scrollY)}px`;
    setTimeout(hide, 1800);
  };
  const target = (e) => e.target instanceof Element && e.target.closest('[data-en]');
  document.addEventListener('pointerdown', (e) => {
    fired = false;
    const el = target(e);
    if (!el) return;
    startX = e.clientX;
    startY = e.clientY;
    clearTimeout(timer);
    timer = setTimeout(() => {
      fired = true;
      show(el);
      if (navigator.vibrate) navigator.vibrate(10);
    }, 450);
  });
  document.addEventListener('pointermove', (e) => {
    if (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10) clearTimeout(timer);
  });
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => clearTimeout(timer));
  // A long-press shows the English only: swallow the tap that follows it.
  document.addEventListener('click', (e) => {
    if (fired) {
      fired = false;
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  document.addEventListener('contextmenu', (e) => {
    const el = target(e);
    if (!el) return;
    e.preventDefault();
    show(el);
  });
}
