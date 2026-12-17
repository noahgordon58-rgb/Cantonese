// Small DOM helpers and shared visual components.

import { parseJyutping, toneGlyphPoints, TONE_NAMES } from './tones.js';
import { spell, spellPhrase } from './spelling.js';

/** h('div.card#id', { onclick, ...attrs }, children...) */
export function h(tag, attrs, ...children) {
  const [, name = 'div', rest = ''] = tag.match(/^([a-z0-9-]*)(.*)$/i);
  const el = document.createElement(name || 'div');
  for (const part of rest.match(/[.#][^.#]+/g) || []) {
    if (part[0] === '.') el.classList.add(part.slice(1));
    else el.id = part.slice(1);
  }
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    children.unshift(attrs);
    attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ` ${v}`;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

const SVGNS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const c of children.flat()) if (c) el.append(c);
  return el;
}

/** A phrase in Noah's spelling (Jyutping with textbook: true) with a pitch line above each syllable showing its tone. */
export function jyutping(str, { large = false, textbook = false } = {}) {
  const syls = parseJyutping(str);
  if (!syls.length) return h('span.jp', str || '');
  return h(
    `span.jp${large ? '.jp-large' : ''}`,
    { 'aria-label': textbook ? str : spellPhrase(str) },
    syls.map((s) => {
      const pts = s.tone ? toneGlyphPoints(s.tone) : null;
      return h(
        'span.syl',
        { title: s.tone ? `Tone ${s.tone}: ${TONE_NAMES[s.tone]}` : '' },
        pts
          ? svg('svg', { class: `tone-glyph t${s.tone}`, viewBox: '0 0 18 12', 'aria-hidden': 'true' }, svg('polyline', { points: pts.map((p) => p.join(',')).join(' ') }))
          : h('span.tone-glyph-empty'),
        h('span.syl-text', textbook || !s.tone ? s.text : spell(s.base))
      );
    })
  );
}

/** Two pitch lines on one chart: reference (hers or textbook) and the learner's attempt. */
export function pitchChart(reference, attempt, { referenceLabel = 'Hers', attemptLabel = 'Yours' } = {}) {
  const W = 300, H = 120, pad = 10;
  const all = [...reference, ...attempt].filter(Number.isFinite);
  const lo = Math.min(-6, ...all), hi = Math.max(6, ...all);
  const x = (i, n) => pad + (i * (W - 2 * pad)) / Math.max(1, n - 1);
  const y = (v) => H - pad - ((v - lo) * (H - 2 * pad)) / (hi - lo);
  const line = (seq, cls) =>
    seq.length ? svg('polyline', { class: cls, points: seq.map((v, i) => `${x(i, seq.length).toFixed(1)},${y(v).toFixed(1)}`).join(' ') }) : null;
  return h(
    'figure.pitch-chart',
    svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Pitch: ${referenceLabel.toLowerCase()} and ${attemptLabel.toLowerCase()}` },
      svg('line', { class: 'pc-mid', x1: pad, x2: W - pad, y1: y(0), y2: y(0) }),
      line(reference, 'pc-ref'),
      line(attempt, 'pc-you')
    ),
    h('figcaption', h('span.key.key-ref', referenceLabel), h('span.key.key-you', attemptLabel))
  );
}

export const TIER_NAMES = { copper: 'Copper', bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum' };

/** label: text or a label element; english: plain text for screen readers when label is an element. */
export function tierBar(label, bar, { locked = null, english = null } = {}) {
  const name = english || (typeof label === 'string' ? label : label.textContent);
  return h(
    'div.tierbar',
    h('div.tierbar-head', h('span.tierbar-label', label), h(`span.tier-chip.tier-${bar.tier}`, TIER_NAMES[bar.tier])),
    h('div.bar', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': bar.pct.toFixed(1), 'aria-label': `${name}, ${TIER_NAMES[bar.tier]}` },
      h(`div.bar-fill.tier-${bar.tier}`, { style: { width: `${Math.max(bar.pct, bar.pct > 0 ? 1.5 : 0)}%` } })
    ),
    locked ? h('p.tierbar-note', locked) : null
  );
}

export function toast(message, { kind = 'info', ms = 3200 } = {}) {
  const el = h(`div.toast.toast-${kind}`, { role: 'status' }, message);
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, ms);
}

export function icon(name) {
  const paths = {
    play: 'M8 5v14l11-7z',
    mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z',
    stop: 'M7 7h10v10H7z',
    close: 'M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z',
    back: 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z',
    check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
    slow: 'M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6zm-1 3v6l5 3 .9-1.5-3.9-2.3V7z',
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
    book: 'M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12V2zM6 4h5v8l-2.5-1.5L6 12z',
    words: 'M3 5h18v2H3zm0 6h12v2H3zm0 6h18v2H3z',
    vocab: 'M3 6h8v5H3zm10 0h8v5h-8zM3 13h5v5H3zm7 0h11v5H10z',
    person: 'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-3 0-8 1.5-8 4.5V21h16v-2.5c0-3-5-4.5-8-4.5z',
  };
  return svg('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: paths[name] || '' }));
}

export function button(label, onclick, { kind = 'primary', iconName = null, disabled = false, ariaLabel = null, type = 'button' } = {}) {
  return h(`button.btn.btn-${kind}${iconName ? `.i-${iconName}` : ''}`, { onclick, disabled, 'aria-label': ariaLabel, type }, iconName ? icon(iconName) : null, label ? h('span', label) : null);
}

export function draftBadge(item) {
  if (item.approved) return h('span.badge.badge-ok', item.corrected ? 'Corrected by her' : 'Checked by her');
  return h('span.badge.badge-draft', 'Not yet checked by her');
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Replace an element's children; accepts nested arrays and skips null/false. */
export function fill(el, ...children) {
  el.replaceChildren();
  append(el, children);
  return el;
}

/** Append children; accepts nested arrays and skips null/false (unlike Element.append). */
export function add(el, ...children) {
  append(el, children);
  return el;
}
