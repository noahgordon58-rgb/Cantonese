// One renderer per exercise type. Each calls done(result, detail) once:
// result is 'good', 'close' or 'again'. Intro cards call done(null).

import { h, button, jyutping, pitchChart, draftBadge, icon, toast, add } from '../ui.js';
import * as audio from '../audio.js';
import * as sfx from '../sfx.js';
import { audioBlob } from '../api.js';
import { state, stateMap, setSoundalike, logUngraded } from '../store.js';
import { assessAttempt, assessSyllable, herSyllables } from '../speech.js';
import { checkTyped, parseJyutping, TONE_NAMES } from '../tones.js';
import { spell, spellPhrase, checkEasy, diffEasy } from '../spelling.js';
import { tileBank, checkTiles } from '../formats.js';
import { labeler } from '../labelview.js';
import { writingWords, pickWord, markCharacter, gradeMarks, readingFormat, meaningChoices } from '../writing.js';
import { glossKey } from '../content.js';

// ---- Shared pieces -------------------------------------------------------------

/** Play buttons for her recording: normal, slower, slowest. */
export function listenControls(item, { autoplay = false, autoplayDelay = 250, kind = 'natural' } = {}) {
  const path = kind === 'careful' ? item.audioCareful || item.audioNatural : item.audioNatural || item.audioCareful;
  if (!path) return null;
  const wrap = h('div.listen-row');
  const playAt = async (rate, btn) => {
    try {
      wrap.querySelectorAll('.btn').forEach((b) => b.classList.remove('playing'));
      btn.classList.add('playing');
      await audio.play(await audioBlob(path), rate);
    } catch (e) {
      toast("Couldn't play her recording. Check your connection.", { kind: 'error' });
      console.error(e);
    } finally {
      btn.classList.remove('playing');
    }
  };
  const main = button('Play', (e) => playAt(1, e.currentTarget), { kind: 'round', iconName: 'play', ariaLabel: 'Play her recording' });
  const slow = button('Slower', (e) => playAt(0.75, e.currentTarget), { kind: 'ghost', iconName: 'slow' });
  const slowest = button('Slowest', (e) => playAt(0.5, e.currentTarget), { kind: 'ghost' });
  add(wrap, main, slow, slowest);
  if (autoplay) setTimeout(() => main.click(), autoplayDelay);
  return wrap;
}

function itemFace(item, { showEnglish = true, showHanzi = true, showJp = true } = {}) {
  return h(
    'div.face',
    showHanzi && item.hanzi ? h('div.hanzi', { lang: 'zh-HK' }, item.hanzi) : null,
    showJp && item.jyutping ? jyutping(item.jyutping, { large: true }) : null,
    showJp && item.jyutpingCasual ? h('p.casual', 'Casual: ', jyutping(item.jyutpingCasual)) : null,
    showEnglish ? h('p.english', item.english) : null
  );
}

function soundalikeLine(item) {
  const s = state.notes.get(item.id);
  return s ? h('p.soundalike', h('span.sa-label', 'Your sound-alike'), ` ${s}`) : null;
}

function selfRate(onRate, { yes = 'I got it', no = 'Not yet' } = {}) {
  return h('div.actions', button(no, () => onRate('again'), { kind: 'secondary' }), button(yes, () => {
    sfx.good();
    onRate('good');
  }, { kind: 'primary' }));
}

// ---- Intro ---------------------------------------------------------------------

export function intro(el, item, done) {
  const input = h('input.input', {
    type: 'text',
    value: state.notes.get(item.id) || '',
    placeholder: 'What does it sound like to you?',
    'aria-label': 'Your sound-alike',
    autocomplete: 'off',
  });
  add(el, 
    h('p.eyebrow', item.own ? 'One of your words' : 'New phrase'),
    itemFace(item),
    item.literal ? h('p.meta', `Literally: ${item.literal}`) : null,
    item.usageNote ? h('p.note', item.usageNote) : null,
    item.nativeNote ? h('p.note.note-her', h('strong', 'Her note: '), item.nativeNote) : null,
    draftBadge(item),
    listenControls(item, { autoplay: true }) || h('p.meta', 'Her recording is on its way. For now, say it using the spelling and the pitch lines above it.'),
    h('label.field', h('span.field-label', 'Your sound-alike'), input),
    h('div.actions', button('Got it', () => {
      setSoundalike(item.id, input.value);
      done(null);
    }))
  );
}

// ---- Still know it? (words he already knew) ----------------------------------------

export function knownCheck(el, item, answer) {
  const reveal = h('div.reveal', { hidden: true }, itemFace(item, { showEnglish: false }), soundalikeLine(item), listenControls(item));
  const showBtn = button('Show me', () => {
    reveal.hidden = false;
    showBtn.remove();
  }, { kind: 'link' });
  add(el,
    h('p.eyebrow', item.own ? 'One of your words' : 'A word you knew'),
    h('p.prompt', item.english),
    h('p.prompt-small', 'Still know it?'),
    reveal,
    showBtn,
    h('div.actions',
      button('No, practise it', () => answer(false), { kind: 'secondary' }),
      button('Yes', () => {
        sfx.good();
        answer(true);
      }, { kind: 'primary' })
    )
  );
}

// ---- Listening ------------------------------------------------------------------
// Three formats, harder as the phrase matures (see formats.js): pick the English,
// arrange her words as Cantonese tiles, or type what she said in Noah's spelling.

export function listening(el, item, done, { distractors, format = 'choice' }) {
  if (format === 'tiles') return listeningTiles(el, item, done, distractors);
  if (format === 'type') return listeningType(el, item, done);
  return listeningChoice(el, item, done, distractors);
}

function continueButton(onclick) {
  const L = labeler();
  return button(L('action:continue', 'Continue'), onclick);
}

function listeningChoice(el, item, done, distractors) {
  const options = shuffle([item, ...distractors.slice(0, 3)]);
  let answered = false;
  const list = h('div.options');
  for (const opt of options) {
    add(list, 
      h('button.option', {
        type: 'button',
        onclick: (e) => {
          if (answered) return;
          answered = true;
          const right = opt.id === item.id;
          if (right) sfx.good();
          e.currentTarget.classList.add(right ? 'right' : 'wrong');
          list.querySelectorAll('.option').forEach((b, n) => options[n].id === item.id && b.classList.add('right'));
          reveal.hidden = false;
          add(next, continueButton(() => done(right ? 'good' : 'again', { format: 'choice' })));
          next.querySelector('button').focus();
        },
      }, opt.english)
    );
  }
  const reveal = h('div.reveal', { hidden: true }, itemFace(item, { showEnglish: false }), soundalikeLine(item));
  const next = h('div.actions');
  add(el, h('p.eyebrow', 'Listen'), h('p.prompt', 'What did she say?'), listenControls(item, { autoplay: true }), list, reveal, next);
}

function tileEl(t, onclick) {
  return h('button.tile', { type: 'button', onclick }, h('span.tile-hanzi', { lang: 'zh-HK' }, t.hanzi), h('span.tile-jp', spellPhrase(t.jp)));
}

function listeningTiles(el, item, done, distractors) {
  const { answer, bank } = tileBank(item, distractors);
  const chosen = []; // slots from the bank, in order
  const line = h('div.tile-line', { 'aria-label': 'Your answer' });
  const pool = h('div.tile-bank', { 'aria-label': 'Her words' });
  const checkBtn = button('Check', () => check(), { disabled: true });
  const out = h('div.result');
  let checked = false;
  const draw = () => {
    line.replaceChildren(...(chosen.length ? chosen.map((slot, n) => tileEl(bank[slot], () => {
      if (checked) return;
      chosen.splice(n, 1);
      draw();
    })) : [h('span.tile-hint', 'Tap her words in the order she said them')]));
    pool.replaceChildren(...bank.map((t) => {
      const b = tileEl(t, () => {
        if (checked || chosen.includes(t.slot)) return;
        chosen.push(t.slot);
        draw();
      });
      if (chosen.includes(t.slot)) b.classList.add('used');
      return b;
    }));
    checkBtn.disabled = chosen.length !== answer.length;
  };
  const check = () => {
    checked = true;
    const { marks, right } = checkTiles(chosen.map((slot) => bank[slot].key), answer.map((t) => t.key));
    line.querySelectorAll('.tile').forEach((b, n) => b.classList.add(marks[n] ? 'right' : 'wrong'));
    pool.hidden = true;
    checkBtn.remove();
    if (right) sfx.good();
    add(out,
      h('p.verdict', right ? 'Right order.' : 'Not quite. Here is what she said:'),
      right ? null : h('div.tile-line.tile-answer', answer.map((t) => tileEl(t, null))),
      h('p.english', item.english),
      soundalikeLine(item),
      listenControls(item),
      h('div.actions', continueButton(() => done(right ? 'good' : 'again', { format: 'tiles', order: chosen.map((slot) => bank[slot].jp).join(' ') })))
    );
  };
  draw();
  add(el, h('p.eyebrow', 'Listen'), h('p.prompt', 'Put her words in order'), listenControls(item, { autoplay: true }), line, pool, h('div.actions', checkBtn), out);
}

function listeningType(el, item, done) {
  const input = jpInput();
  const out = h('div.result');
  const checkBtn = button('Check', null, { type: 'submit' });
  const form = h('form', {
    onsubmit: (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      input.disabled = true;
      checkBtn.remove();
      const verdict = typedVerdict(input.value, item);
      const result = verdict === 'exact' ? 'good' : verdict === 'tones' ? 'close' : 'again';
      if (result === 'good') sfx.good();
      else if (result === 'close') sfx.close();
      add(out,
        h('p.verdict', verdict === 'exact' ? 'Exactly right.' : verdict === 'tones' ? 'You caught the sounds.' : 'Not quite.'),
        verdict === 'exact' ? null : typedDiffView(input.value, item),
        itemFace(item),
        listenControls(item),
        h('div.actions', continueButton(() => done(result, { format: 'type', typed: input.value, verdict })))
      );
    },
  }, h('label.field', h('span.field-label', 'Type what she said'), input), h('div.actions', checkBtn));
  add(el, h('p.eyebrow', 'Listen'), h('p.prompt', 'What did she say?'), listenControls(item, { autoplay: true }), form, out);
}

function jpInput() {
  return h('input.input.input-jp', {
    type: 'text', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
    placeholder: 'e.g. lay ho', 'aria-label': 'How it sounds, in your spelling',
  });
}

/** Typed answers are in Noah's spelling, without tones (tones are judged when speaking). Typed Jyutping still counts. */
function typedVerdict(typed, item) {
  const forms = [item.jyutping, item.jyutpingCasual];
  if (checkEasy(typed, forms) === 'exact') return 'exact';
  return /[1-6]/.test(typed) ? checkTyped(typed, forms) : 'wrong';
}

/** Exactly which syllable was wrong in a typed answer. */
export function typedDiffView(typed, item) {
  const d = diffEasy(typed, [item.jyutping, item.jyutpingCasual]);
  if (!d.rows.length) return null;
  const notes = [];
  const chips = d.rows.map((r) => {
    const cls = { ok: 'ok', tone: 'tone', notone: 'tone', sound: 'bad', missing: 'bad' }[r.status];
    if (r.status === 'tone') notes.push(`${r.expected}: you typed tone ${r.typedTone}; it's tone ${r.expectedTone} (${TONE_NAMES[r.expectedTone]}).`);
    if (r.status === 'notone') notes.push(`${r.expected}: add the tone number, ${r.expectedTone} (${TONE_NAMES[r.expectedTone]}).`);
    if (r.status === 'sound') notes.push(`${r.expected}: you typed “${r.typed}”.`);
    if (r.status === 'missing') notes.push(`${r.expected}: missing.`);
    return h(`span.diff-syl.diff-${cls}`, { title: r.status }, h('span.diff-exp', r.expected), r.status === 'ok' ? null : h('span.diff-typed', r.typed || '—'));
  });
  if (d.extra.length) notes.push(`Not in the answer: ${d.extra.join(' ')}.`);
  return h('div.typed-diff', h('div.diff-row', { 'aria-hidden': 'true' }, chips), notes.length ? h('ul.diff-notes', notes.slice(0, 4).map((n) => h('li', n))) : null);
}

// ---- Speaking -------------------------------------------------------------------

export function speaking(el, item, done) {
  let peeked = false;
  let attemptBlob = null;
  let assessment = null;

  // The usage note often contains the answer's characters, so it waits until after the attempt.
  const prompt = h('div', h('p.eyebrow', 'Say it'), h('p.prompt', item.english));
  const peekBtn = button('Show me first', () => {
    peeked = true;
    peekBtn.remove();
    add(peekArea, itemFace(item, { showEnglish: false }), soundalikeLine(item), listenControls(item, { autoplay: true }));
  }, { kind: 'link' });
  const peekArea = h('div.peek');
  const recArea = h('div.rec-area');
  const result = h('div.result');
  add(el, prompt, peekArea, recArea, peekBtn, result);

  if (!audio.micSupported()) {
    add(recArea, h('p.meta', "This browser can't use the microphone. Say it out loud, then check."));
    add(recArea, button('Check', () => {
      recArea.remove();
      peekBtn.remove();
      showAnswer(null);
    }));
    return;
  }
  add(recArea, recordButton({
    onBlob: async (blob, pcm) => {
      attemptBlob = blob;
      result.replaceChildren(h('p.meta', 'Listening to your tones…'));
      try {
        assessment = await assessAttempt(item, blob, pcm);
      } catch (e) {
        console.error(e);
        assessment = { verdict: 'unclear', reference: [], attempt: [] };
      }
      peekBtn.remove();
      showAnswer(assessment);
    },
    onError: (e) => {
      recArea.replaceChildren(h('p.meta', micErrorText(e)), button('Check without recording', () => {
        recArea.remove();
        peekBtn.remove();
        showAnswer(null);
      }));
    },
  }));

  function showAnswer(a) {
    result.replaceChildren();
    if (!peeked) add(result, itemFace(item, { showEnglish: false }), soundalikeLine(item));
    if (item.usageNote) add(result, h('p.meta', item.usageNote));
    if (a && a.reference && a.reference.length) {
      add(result, pitchChart(a.reference, a.attempt, { referenceLabel: a.source === 'her' ? 'Hers' : 'Textbook tones' }));
    }
    add(result, h('p.verdict', verdictText(a, item)));
    if (a && a.syllables && a.syllables.length) add(result, syllableFeedback(item, a));
    if (a && a.verdict === 'perfect') sfx.good();
    else if (a && a.verdict === 'close') sfx.close();
    const plays = h('div.listen-row');
    if (attemptBlob) add(plays, button('Yours', () => audio.play(attemptBlob), { kind: 'ghost', iconName: 'play' }));
    const hers = listenControls(item);
    if (hers) add(plays, ...hers.children);
    if (plays.children.length) add(result, plays);
    if (attemptBlob) {
      add(result, button('Try again', () => {
        result.replaceChildren();
        recArea.hidden = false;
      }, { kind: 'link' }));
      recArea.hidden = true;
    }
    const tone = a ? a.verdict : 'none';
    // No tone check (couldn't hear, or no microphone): not graded until the check is tuned
    // with Valerie's recordings on real phones (Noah, 17 Dec). It stays due and comes back.
    if (tone === 'unclear' || tone === 'none') {
      add(result, h('p.meta', 'Not marked this time: the tone check needs to hear you.'), h('div.actions', button('Skip for now', () => {
        logUngraded(item.id, 'speaking', detail(tone));
        done(null);
      }, { kind: 'secondary' })));
      return;
    }
    add(result, 
      h('p.prompt-small', 'Were the sounds right?'),
      h('div.actions',
        button('Not quite', () => done('again', detail(tone)), { kind: 'secondary' }),
        button('Yes', () => {
          let r = tone === 'perfect' ? 'good' : 'close';
          if (peeked && r === 'good') r = 'close';
          done(r, detail(tone));
        })
      )
    );
  }
  const detail = (tone) => ({ tone, peeked, toneDistance: assessment ? assessment.distance : null, source: assessment ? assessment.source : null });
}

function verdictText(a, item) {
  if (!a) return 'Compare with the spelling and her recording.';
  const against = a.source === 'her' ? 'hers' : 'the textbook tones';
  switch (a.verdict) {
    case 'perfect':
      return `Tones match ${against}. Perfect.`;
    case 'close':
      return `Close. Your pitch line drifts from ${against}; look where the lines part.`;
    case 'off':
      return `The tone shape is different from ${against}. ${toneTip(item)}`;
    case 'unclear':
      return "I couldn't hear enough voice to check the tones. Try again a little louder or closer.";
    default:
      return 'No tone check for this one yet.';
  }
}

function toneTip(item) {
  const syls = parseJyutping(item.jyutping);
  const first = syls.find((s) => s.tone);
  return first ? `“${spell(first.base)}” is ${TONE_NAMES[first.tone]}.` : '';
}

/**
 * One chip per syllable (✓, ✗ or ?). Tap a chip: its note, play just that part of your
 * attempt (and of hers, when her recording can be split), and try that syllable again alone.
 */
function syllableFeedback(item, a) {
  const panel = h('div.syl-panel', { hidden: true });
  const chips = a.syllables.map((s, n) =>
    h(`button.syl-chip.${s.ok === true ? 'ok' : s.ok === false ? 'bad' : 'unk'}`, {
      type: 'button',
      'aria-label': `${spell(s.text.replace(/[1-6]$/, ''))}: ${s.ok === true ? 'right' : s.ok === false ? 'check this one' : 'not marked'}`,
      onclick: (e) => {
        chipRow.querySelectorAll('.syl-chip').forEach((c) => c.classList.remove('selected'));
        e.currentTarget.classList.add('selected');
        openPanel(n);
      },
    }, h('span.syl-mark', { 'aria-hidden': 'true' }, s.ok === true ? '✓' : s.ok === false ? '✗' : '?'), h('span', spell(s.text.replace(/[1-6]$/, ''))))
  );
  const chipRow = h('div.syl-row', chips);
  const wrong = a.syllables.filter((s) => s.ok === false);
  const summary = wrong.length
    ? h('ul.syl-notes', wrong.slice(0, 3).map((s) => h('li', s.note)))
    : a.syllables.some((s) => s.ok === true)
      ? h('p.meta', 'Each syllable has the right shape for its tone.')
      : null;

  function openPanel(n) {
    const s = a.syllables[n];
    panel.hidden = false;
    const retryOut = h('p.meta');
    const playMine = s.t0 != null && a.audio
      ? button('Yours', () => audio.playPart(a.audio, s.t0, s.t1), { kind: 'ghost', iconName: 'play' })
      : null;
    const playHers = (item.audioNatural || item.audioCareful)
      ? button('Hers', async () => {
          const hers = await herSyllables(item);
          const hs = hers && hers.syllables[n];
          if (hs && hs.t0 != null) return audio.playPart(hers.audio, hs.t0, hs.t1);
          toast("Couldn't find that syllable in her recording, so here is all of it.");
          try {
            await audio.play(await audioBlob(item.audioCareful || item.audioNatural));
          } catch {
            /* toast already shown elsewhere */
          }
        }, { kind: 'ghost', iconName: 'play' })
      : null;
    panel.replaceChildren(
      h('p', h('strong', spell(s.text.replace(/[1-6]$/, ''))), ` · ${TONE_NAMES[s.tone]} tone`),
      h('p.syl-note', s.note),
      h('div.listen-row', playMine, playHers),
      h('p.prompt-small', 'Try just this one'),
      recordButton({
        maxSeconds: 4,
        autoStop: { silenceMs: 700, minSpeechMs: 150 },
        label: `Say “${spell(s.text.replace(/[1-6]$/, ''))}”`,
        onBlob: async (blob, pcm) => {
          const r = pcm ? assessSyllable(s.text, pcm) : null;
          if (!r) return (retryOut.textContent = "Couldn't check that one.");
          retryOut.textContent = r.ok === true ? `✓ That's it: ${TONE_NAMES[s.tone]}.` : r.note.replace(/^[^:]+:\s*/, '');
          if (r.ok === true) sfx.good();
        },
      }),
      retryOut
    );
  }
  return h('div.syl-feedback',
    h('p.prompt-small', 'Syllable by syllable'),
    chipRow,
    summary,
    panel,
    h('p.syl-caveat', 'Checked against the textbook shape of each tone. The split between syllables is an estimate, and sentence particles are not marked.')
  );
}

export function micErrorText(e) {
  if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) return 'Microphone access is blocked. Allow it in your browser settings for this app, then try again.';
  if (e && e.name === 'NotFoundError') return 'No microphone found.';
  return "The microphone didn't start.";
}

/** Tap to record, tap to stop. Shows a live level ring. */
/**
 * The record button. It stops by itself when you stop talking (0.6.0); tapping again stops it
 * straight away. autoStop: options for silence.js, or false to record until tapped.
 */
export function recordButton({ onBlob, onError, maxSeconds = 12, label = 'Tap and speak', autoStop = {} }) {
  let rec = null;
  let raf = 0;
  const ring = h('span.rec-ring');
  const caption = h('span.rec-caption', label);
  const btn = h('button.rec-btn', { type: 'button', 'aria-label': 'Record' }, ring, icon('mic'));
  const finish = async () => {
    cancelAnimationFrame(raf);
    btn.classList.remove('recording');
    caption.textContent = label;
    const r = rec;
    rec = null;
    btn.disabled = true;
    try {
      const { blob, pcm } = await r.stop();
      if (blob.size < 500) throw new Error('Recording was empty');
      await onBlob(blob, pcm);
    } catch (e) {
      console.error(e);
      toast('That recording was empty. Try again.', { kind: 'error' });
    } finally {
      btn.disabled = false;
    }
  };
  btn.addEventListener('click', async () => {
    if (rec) return finish();
    try {
      audio.stop();
      audio.audioContext(); // create/resume inside the tap itself: iPhones require this
      rec = await audio.startRecording({ maxSeconds, autoStop, onAutoStop: () => rec && finish() });
    } catch (e) {
      console.error(e);
      onError ? onError(e) : toast(micErrorText(e), { kind: 'error' });
      return;
    }
    btn.classList.add('recording');
    btn.setAttribute('aria-label', 'Stop recording');
    caption.textContent = autoStop ? 'Listening… stops when you finish' : 'Tap to stop';
    const tick = () => {
      if (!rec) return;
      ring.style.transform = `scale(${1 + rec.level() * 0.6})`;
      raf = requestAnimationFrame(tick);
    };
    tick();
  });
  return h('div.rec-wrap', btn, caption);
}

// ---- Typing ---------------------------------------------------------------------

export function typing(el, item, done) {
  const input = jpInput();
  const out = h('div.result');
  const form = h('form', {
    onsubmit: (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      input.disabled = true;
      checkBtn.remove();
      const verdict = typedVerdict(input.value, item);
      const result = verdict === 'exact' ? 'good' : verdict === 'tones' ? 'close' : 'again';
      if (result === 'good') sfx.good();
      else if (result === 'close') sfx.close();
      add(out, 
        h('p.verdict', verdict === 'exact' ? 'Exactly right.' : verdict === 'tones' ? 'Sounds right.' : 'Not quite. Here it is:'),
        verdict === 'exact' ? null : typedDiffView(input.value, item),
        itemFace(item, { showEnglish: false }),
        listenControls(item, { autoplay: true, autoplayDelay: result === 'again' ? 250 : 900 }),
        h('div.actions', continueButton(() => done(result, { typed: input.value, verdict })))
      );
    },
  }, h('label.field', h('span.field-label', 'Type how it sounds'), input));
  const checkBtn = button('Check', null, { type: 'submit' });
  add(form, h('div.actions', checkBtn));
  add(el, h('p.eyebrow', 'Type it'), h('p.prompt', item.english), form, out);
  setTimeout(() => input.focus(), 50);
}

// ---- Reading --------------------------------------------------------------------

// 0.8.1 (Noah, 19 Dec): reading is reading characters. Nothing but the characters shows until
// you check. A phrase starts as single words (one per card, moving through its words); the whole
// sentence comes once its reading has been right a few times.
export const READ_SENTENCE_STAGE = 3;

export function reading(el, item, done) {
  const st = stateMap().get(`${item.id}|reading`);
  const reps = st ? st.reps || 0 : 0;
  const words = writingWords(item, state.model.lexicon);
  const wordMode = words.length > 1 && (!st || (st.stage || 0) < READ_SENTENCE_STAGE);
  const picked = wordMode ? pickWord(words, reps).word : null;
  const shown = picked ? picked.h : item.hanzi;
  const isWord = !!picked || words.length <= 1;
  const glossary = state.model.glossary || {};
  const meaning = picked ? glossary[glossKey(glossary, picked)] || null : item.english;
  // 0.8.2: every other time, pick the meaning from four (needs a meaning to test).
  const format = meaning ? readingFormat(reps) : 'aloud';
  const out = h('div.result');

  const answerFace = () => picked
    ? h('div.face',
      picked.j ? jyutping(picked.j, { large: true }) : null,
      h('p.english', meaning || item.english),
      h('p.meta', 'In the phrase:'),
      h('p.read-context', { lang: 'zh-HK' }, highlightWord(item.hanzi, picked.h)),
      item.jyutping ? jyutping(item.jyutping) : null,
      h('p.meta', item.english))
    : itemFace(item, { showHanzi: false });

  add(el,
    h('p.eyebrow', 'Read it', h('span.mode-tag', isWord ? 'Word' : 'Sentence')),
    h('div.hanzi.hanzi-xl.read-chars', { lang: 'zh-HK' }, shown));

  if (format === 'choice') {
    const met = new Set([...stateMap().keys()].map((k) => k.split('|')[0]));
    const metItems = state.model.items.filter((i) => met.has(i.id) && i.id !== item.id && i.hanzi);
    let metPool;
    let anyPool;
    if (picked) {
      const tileMeanings = (its) => its.flatMap((i) => (i.tiles || []).filter((t) => t.h !== picked.h).map((t) => glossary[glossKey(glossary, t)]));
      metPool = tileMeanings(metItems).filter((m) => m && !m.startsWith('('));
      anyPool = Object.values(glossary).filter((m) => m && !m.startsWith('('));
    } else {
      metPool = metItems.map((i) => i.english);
      anyPool = state.model.items.filter((i) => i.id !== item.id && i.english).map((i) => i.english);
    }
    const options = shuffle([meaning, ...meaningChoices(meaning, metPool, anyPool)]);
    let answered = false;
    const list = h('div.options');
    for (const opt of options) {
      add(list, h('button.option', {
        type: 'button',
        onclick: (e) => {
          if (answered) return;
          answered = true;
          const right = opt === meaning;
          if (right) sfx.good();
          e.currentTarget.classList.add(right ? 'right' : 'wrong');
          list.querySelectorAll('.option').forEach((b, n) => options[n] === meaning && b.classList.add('right'));
          add(out, answerFace(), listenControls(item, { autoplay: !picked }),
            h('div.actions', continueButton(() => done(right ? 'good' : 'again', { format: 'choice', word: picked ? picked.h : null }))));
        },
      }, opt));
    }
    add(el, h('p.prompt-small', 'What does it mean?'), list, out);
    return;
  }

  const show = button('Check', () => {
    show.remove();
    add(out, answerFace(), listenControls(item, { autoplay: !picked }),
      selfRate((r) => done(r, { format: 'aloud', word: picked ? picked.h : null }), { yes: 'I read it', no: 'Not yet' }));
  });
  add(el,
    h('p.meta', isWord ? 'Say it out loud and think what it means.' : 'Read the whole sentence out loud and think what it means.'),
    h('div.actions', show),
    out);
}

function highlightWord(hanzi, word) {
  const at = (hanzi || '').indexOf(word);
  if (at < 0) return hanzi;
  return [hanzi.slice(0, at), h('mark.read-word', word), hanzi.slice(at + word.length)];
}

// ---- Writing --------------------------------------------------------------------
// 0.8.0: one word per card, one character at a time in a big box, with stroke order checked
// (Hanzi Writer). A stroke drawn out of order is named as such. Characters without stroke data
// fall back to free drawing with a self-check.

const strokeCache = new Map();
let HanziWriterLib = null;

async function loadStrokes(ch) {
  if (strokeCache.has(ch)) return strokeCache.get(ch);
  const p = fetch(`vendor/hanzi/${encodeURIComponent(ch)}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  strokeCache.set(ch, p);
  return p;
}

async function hanziWriter() {
  if (!HanziWriterLib) HanziWriterLib = (await import('../../vendor/hanzi-writer.js')).default;
  return HanziWriterLib;
}

const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

function gridSvg(size) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('class', 'write-grid');
  svg.setAttribute('aria-hidden', 'true');
  for (const [x1, y1, x2, y2] of [[0, 0, size, size], [size, 0, 0, size], [size / 2, 0, size / 2, size], [0, size / 2, size, size / 2]]) {
    const l = document.createElementNS(ns, 'line');
    Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => l.setAttribute(k, v));
    svg.appendChild(l);
  }
  return svg;
}

export function writing(el, item, done) {
  const st = stateMap().get(`${item.id}|writing`);
  const reps = st ? st.reps || 0 : 0;
  const words = writingWords(item, state.model.lexicon);
  const picked = pickWord(words, reps);
  if (!picked) return freeWriting(el, item, item.hanzi, done);
  const { word } = picked;
  const chars = [...word.h];
  // First time: a faint outline to write over. After that: from memory.
  const traced = !st || !st.reps;
  const size = Math.min(300, window.innerWidth - 56);
  const pad = 14;
  const scale = (size - 2 * pad) / 1024;
  const toChar = ([px, py]) => [(px - pad) / scale, (size - 124 * scale - pad - py) / scale];
  let peeked = false;
  const marks = [];
  const drawnByChar = [];

  const gloss = state.model.glossary && (state.model.glossary[glossKey(state.model.glossary, word)] || null);
  const hanCount = [...(item.hanzi || '')].filter((c) => /\p{Script=Han}/u.test(c)).length;
  const context = hanCount > chars.length ? sentenceBlank(item.hanzi, word.h) : null;
  const progress = h('div.write-progress', { 'aria-hidden': 'true' }, chars.map(() => h('span.write-slot', '')));
  const status = h('p.write-status', { 'aria-live': 'polite' },
    traced ? 'Write over the outline, in the order you think is right.' : 'Write it from memory. The order is marked when you finish.');
  const box = h('div.write-box', { style: { width: `${size}px`, height: `${size}px` } });
  const target = h('div.write-target');
  const canvas = h('canvas.write-canvas', { width: size * 2, height: size * 2, style: { width: `${size}px`, height: `${size}px` }, 'aria-label': 'Writing area' });
  add(box, gridSvg(size), target, canvas);
  const out = h('div.result');
  const ctx = canvas.getContext('2d');
  let strokes = [];
  let current = null;

  const redraw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = cssVar('--ink', '#2b1d12');
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of [...strokes, current].filter(Boolean)) {
      ctx.beginPath();
      s.forEach(([x, y], k) => (k ? ctx.lineTo(x * 2, y * 2) : ctx.moveTo(x * 2, y * 2)));
      ctx.stroke();
    }
  };
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * size, ((e.clientY - r.top) / r.height) * size];
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    current = [pos(e)];
    redraw();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current) return;
    current.push(pos(e));
    redraw();
  });
  const endStroke = () => {
    if (current && current.length > 1) strokes.push(current);
    current = null;
    redraw();
    doneBtn.disabled = !strokes.length;
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  let writer = null;
  let charIndex = 0;
  let charData = null;
  const undoBtn = button('Undo', () => { strokes.pop(); redraw(); doneBtn.disabled = !strokes.length; }, { kind: 'ghost' });
  const clearBtn = button('Clear', () => { strokes = []; redraw(); doneBtn.disabled = true; }, { kind: 'ghost' });
  const peekBtn = button('Show it written', () => {
    if (!writer) return;
    peeked = true;
    writer.showCharacter();
    say('Have a look, then carry on writing.');
  }, { kind: 'secondary' });
  // The outline: on at first (trace), off from memory. Either way it can be switched (Noah, 20 Dec):
  // hide it to test yourself from fresh memory. Switching it on in a from-memory card counts as a look.
  let outlineOn = traced;
  const modeTag = h('span.mode-tag', traced ? 'Trace' : 'From memory');
  const outlineBtn = button(traced ? 'Hide outline' : 'Show outline', () => setOutline(!outlineOn), { kind: 'secondary' });
  function setOutline(on) {
    outlineOn = on;
    outlineBtn.textContent = on ? 'Hide outline' : 'Show outline';
    modeTag.textContent = on ? 'Trace' : 'From memory';
    if (on && !traced) peeked = true;
    if (writer) (on ? writer.showOutline() : writer.hideOutline());
    say(on ? 'Write over the outline, in the order you think is right.' : 'Write it from memory. The order is marked when you finish.');
  }
  const doneBtn = button(chars.length > 1 ? 'Next character' : 'Done', () => finishChar());
  doneBtn.disabled = true;
  const controls = h('div.actions.write-actions', undoBtn, clearBtn, outlineBtn, peekBtn, doneBtn);

  add(el,
    h('p.eyebrow', 'Write it', modeTag),
    h('p.prompt', item.english),
    context,
    h('p.write-word', word.j ? jyutping(word.j, { large: true }) : null, gloss ? h('span.meta', ` ${gloss}`) : null),
    chars.length > 1 ? h('p.meta', `${chars.length} characters, one at a time.`) : null,
    progress,
    box,
    status,
    controls,
    out
  );

  const say = (text) => { status.textContent = text; };

  async function startChar() {
    const ch = chars[charIndex];
    [...progress.children].forEach((c, k) => c.classList.toggle('current', k === charIndex));
    strokes = [];
    redraw();
    doneBtn.disabled = true;
    if (charIndex === chars.length - 1) doneBtn.textContent = 'Done';
    charData = await loadStrokes(ch);
    target.dataset.char = ch; // for the end-to-end test
    target.replaceChildren();
    writer = null;
    if (!charData) {
      peekBtn.hidden = true;
      outlineBtn.hidden = true;
      return;
    }
    peekBtn.hidden = false;
    outlineBtn.hidden = false;
    const HW = await hanziWriter();
    writer = HW.create(target, ch, {
      width: size, height: size, padding: pad,
      showCharacter: false, showOutline: outlineOn,
      strokeColor: cssVar('--muted', '#74604a'), outlineColor: cssVar('--line', '#dcc69c'),
      charDataLoader: (_c, onLoad) => onLoad(charData),
    });
  }

  function finishChar() {
    const ch = chars[charIndex];
    const drawn = strokes.map((s) => s.map(toChar));
    drawnByChar.push({ ch, drawn, data: charData });
    if (charData) marks.push(markCharacter(drawn, charData.medians));
    const slot = progress.children[charIndex];
    slot.textContent = ch;
    slot.classList.remove('current');
    slot.classList.add('done');
    charIndex++;
    if (charIndex < chars.length) {
      say('Next character.');
      startChar();
    } else finishWord();
  }

  function finishWord() {
    controls.remove();
    box.remove();
    status.remove();
    progress.remove();
    const result = marks.length ? gradeMarks(marks, { peeked }) : 'close';
    if (result === 'good') sfx.good();
    else if (result === 'close') sfx.close();
    const slips = marks.reduce((s, m) => s + m.orderSlips, 0);
    const shape = marks.reduce((s, m) => s + m.missing.length + m.extra, 0);
    const back = marks.reduce((s, m) => s + m.backwards, 0);
    const lines = [];
    if (!marks.length) lines.push('No stroke guide for this word, so only the shape can be compared.');
    else if (!slips) lines.push('Stroke order right.');
    else lines.push(`${slips} stroke${slips > 1 ? 's' : ''} out of order (in red). Order matters, so this comes back sooner.`);
    if (shape) lines.push(`${shape} stroke${shape > 1 ? 's' : ''} didn't match the character: missing, joined or extra.`);
    if (back) lines.push(`${back} stroke${back > 1 ? 's' : ''} drawn backwards. Strokes go left to right and top to bottom.`);
    if (peeked) lines.push(traced ? 'You looked at it written this time, so it comes back soon.' : 'You looked at the outline or the character this time, so it comes back soon.');
    add(out,
      h('p.verdict', { class: `verdict-${result}` }, result === 'good' ? 'Well written.' : result === 'close' ? 'Nearly.' : 'Keep practising this one.'),
      lines.map((l) => h('p.meta', l)),
      h('div.write-review', drawnByChar.map((c, k) => charReview(c, c.data ? marks[drawnByChar.slice(0, k).filter((x) => x.data).length] : null))),
      context ? h('p.meta', { lang: 'zh-HK' }, item.hanzi) : null,
      continueButton(() => done(result, { word: word.h, orderSlips: slips, shape, peeked }))
    );
  }

  startChar();
}

const SVGNS_W = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, text) {
  const e = document.createElementNS(SVGNS_W, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

/** One character after writing: his strokes (red where out of order) beside the right order. */
function charReview({ ch, drawn, data }, mark) {
  const card = h('div.write-char-review');
  // His version.
  const mine = svgEl('svg', { viewBox: '0 0 1024 1024', class: 'write-mine', role: 'img', 'aria-label': `Your ${ch}` });
  if (data) {
    const g = svgEl('g', { transform: 'scale(1,-1) translate(0,-900)' });
    data.strokes.forEach((p) => g.appendChild(svgEl('path', { d: p, class: 'ghost' })));
    mine.appendChild(g);
  }
  drawn.forEach((s, i) => {
    const m = mark && mark.strokes[i];
    const cls = !m ? 'mine' : m.stroke == null ? 'mine extra' : m.order === 'ok' ? 'mine ok' : 'mine slip';
    mine.appendChild(svgEl('polyline', { points: s.map(([x, y]) => `${Math.round(x)},${Math.round(900 - y)}`).join(' '), class: cls }));
    // Number only the strokes that went wrong, so the picture stays readable.
    if (m && m.order !== 'ok') {
      const [x, y] = s[0];
      mine.appendChild(svgEl('text', { x: Math.round(x), y: Math.round(900 - y), class: `num ${cls}` }, String(i + 1)));
    }
  });
  const left = h('figure', mine, h('figcaption', 'Yours'));
  if (!data) return add(card, left, h('figure', h('div.write-reveal-big', { lang: 'zh-HK' }, ch), h('figcaption', 'The character')));
  // The right order: numbered strokes, and a button to watch it written.
  const right = svgEl('svg', { viewBox: '0 0 1024 1024', class: 'write-right', role: 'img', 'aria-label': `${ch} with its strokes numbered` });
  const g2 = svgEl('g', { transform: 'scale(1,-1) translate(0,-900)' });
  const slipped = new Set(mark ? mark.strokes.filter((x) => x.order === 'early' || x.order === 'late').map((x) => x.stroke) : []);
  data.strokes.forEach((p, j) => g2.appendChild(svgEl('path', { d: p, class: slipped.has(j) ? 'stroke slip' : mark && mark.missing.includes(j) ? 'stroke missing' : 'stroke' })));
  right.appendChild(g2);
  data.medians.forEach((m, j) => right.appendChild(svgEl('text', { x: m[0][0], y: 900 - m[0][1], class: 'num' }, String(j + 1))));
  const anim = h('div.write-anim');
  const watch = button('Watch it written', async () => {
    const HW = await hanziWriter();
    anim.replaceChildren();
    right.style.display = 'none';
    const w = HW.create(anim, ch, {
      width: 200, height: 200, padding: 8, showOutline: true, showCharacter: false,
      strokeColor: cssVar('--ink', '#2b1d12'), outlineColor: cssVar('--line', '#dcc69c'),
      strokeAnimationSpeed: 0.8, delayBetweenStrokes: 350,
      charDataLoader: (_c, onLoad) => onLoad(data),
    });
    w.animateCharacter();
  }, { kind: 'ghost' });
  const slipNotes = mark ? mark.strokes.map((s, i) => (s.order === 'early' || s.order === 'late') ? `Your stroke ${i + 1} is stroke ${s.stroke + 1}.` : null).filter(Boolean) : [];
  return add(card,
    h('div.write-pair', left, h('figure', right, anim, h('figcaption', 'Right order'))),
    slipNotes.length ? h('p.meta.write-slip-note', slipNotes.join(' ')) : null,
    h('div.actions', watch)
  );
}

/** The sentence with the word to write shown as empty boxes. */
function sentenceBlank(hanzi, word) {
  const at = (hanzi || '').indexOf(word);
  if (at < 0) return null;
  return h('p.write-context', { lang: 'zh-HK' },
    hanzi.slice(0, at),
    h('span.write-gap', { 'aria-label': 'the word to write' }, [...word].map(() => '□').join('')),
    hanzi.slice(at + word.length));
}

function drawPad(size) {
  const canvas = h('canvas.write-canvas', { width: size * 2, height: size * 2, style: { width: `${size}px`, height: `${size}px` }, 'aria-label': 'Writing area' });
  const ctx = canvas.getContext('2d');
  let drawing = false;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
  };
  canvas.addEventListener('pointerdown', (e) => {
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    ctx.strokeStyle = cssVar('--ink', '#222');
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(...pos(e));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    ctx.lineTo(...pos(e));
    ctx.stroke();
  });
  const end = () => (drawing = false);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  return { canvas, clear: () => ctx.clearRect(0, 0, canvas.width, canvas.height) };
}

/** Free drawing for a word with no stroke data at all, checked by eye. */
function freeWriting(el, item, text, done) {
  const size = Math.min(300, window.innerWidth - 56);
  const pad = drawPad(size);
  const out = h('div.result');
  const controls = h('div.actions',
    button('Clear', () => pad.clear(), { kind: 'secondary' }),
    button('Show', () => {
      controls.remove();
      add(out, h('div.hanzi.hanzi-xl', { lang: 'zh-HK' }, text), selfRate((r) => done(r), { yes: 'Matched', no: 'Not yet' }));
    })
  );
  const box = h('div.write-box', { style: { width: `${size}px`, height: `${size}px` } }, gridSvg(size), pad.canvas);
  add(el, h('p.eyebrow', 'Write it'), h('p.prompt', item.english), item.jyutping ? jyutping(item.jyutping) : null, box, controls, out);
}

function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
