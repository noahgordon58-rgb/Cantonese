// Jyutping helpers: parsing, tone shapes and answer checking.
// Pure functions, no browser APIs, so they can be tested in Node.

// Chao tone letters for Hong Kong Cantonese (5 = highest pitch, 1 = lowest).
// Tone 1 is often said high falling (53) as well; both are accepted by shape checks.
export const TONE_SHAPES = {
  1: [5, 5],
  2: [3, 5],
  3: [3, 3],
  4: [2, 1],
  5: [2, 3],
  6: [2, 2],
};

export const TONE_NAMES = {
  1: 'high level',
  2: 'rising',
  3: 'mid level',
  4: 'low falling',
  5: 'low rising',
  6: 'low level',
};

const SYLLABLE = /^([a-z]+)([1-6])$/;

/** Split a Jyutping string into syllables: [{ text, base, tone }]. Unknown tokens are kept with tone null. */
export function parseJyutping(str) {
  if (!str) return [];
  return str
    .toLowerCase()
    .replace(/[^a-z1-6\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const m = tok.match(SYLLABLE);
      return m ? { text: tok, base: m[1], tone: Number(m[2]) } : { text: tok, base: tok, tone: null };
    });
}

/** True if a syllable is "checked" (ends in p, t or k): these are short. */
export function isChecked(base) {
  return /[ptk]$/.test(base);
}

/**
 * Textbook pitch target for a Jyutping string, in semitones around the speaker's
 * usual pitch. Each syllable gives `pointsPerSyllable` points (fewer for short ones).
 */
export function targetContour(jyutping, pointsPerSyllable = 10) {
  const out = [];
  for (const syl of parseJyutping(jyutping)) {
    if (!syl.tone) continue;
    const [a, b] = TONE_SHAPES[syl.tone];
    const n = isChecked(syl.base) ? Math.max(3, Math.round(pointsPerSyllable * 0.6)) : pointsPerSyllable;
    for (let i = 0; i < n; i++) {
      const level = a + ((b - a) * i) / (n - 1);
      out.push(chaoToSemitones(level));
    }
  }
  return out;
}

/** Map a Chao level (1 to 5) to semitones from the speaker's centre (level 3). */
export function chaoToSemitones(level) {
  return (level - 3) * 2.2;
}

function normaliseAnswer(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^a-z1-6]/g, '');
}

/**
 * Check a typed Jyutping answer.
 * Returns 'exact' (letters and tones right), 'tones' (letters right, tone numbers wrong
 * or missing) or 'wrong'. Any of the accepted forms (standard, casual, her correction) counts.
 */
export function checkTyped(answer, acceptedForms) {
  const a = normaliseAnswer(answer);
  if (!a) return 'wrong';
  const forms = acceptedForms.filter(Boolean).map(normaliseAnswer).filter(Boolean);
  if (forms.some((f) => f === a)) return 'exact';
  const strip = (s) => s.replace(/[1-6]/g, '');
  if (forms.some((f) => strip(f) === strip(a))) return 'tones';
  return 'wrong';
}

/** Small inline SVG path (0..1 box) drawing a tone's pitch line, for display above Jyutping. */
export function toneGlyphPoints(tone, w = 18, h = 12) {
  const shape = TONE_SHAPES[tone];
  if (!shape) return null;
  const y = (lvl) => h - ((lvl - 1) / 4) * (h - 2) - 1;
  return [
    [1, y(shape[0])],
    [w - 1, y(shape[1])],
  ];
}

/** Split a typed answer into syllables, also when spaces are missing ("nei5hou2"). */
export function tokeniseTyped(answer) {
  const out = [];
  const clean = (answer || '').toLowerCase().normalize('NFKC').replace(/[^a-z1-6]+/g, ' ').trim();
  for (const word of clean.split(/\s+/).filter(Boolean)) {
    for (const m of word.match(/[a-z]+[1-6]?|[1-6]/g) || []) {
      const mm = m.match(/^([a-z]*)([1-6])?$/);
      out.push({ text: m, base: mm[1], tone: mm[2] ? Number(mm[2]) : null });
    }
  }
  return out;
}

/**
 * Exactly which syllables of a typed answer were wrong, against the closest accepted form.
 * Returns { form, rows, extra } where rows has one entry per syllable of the right answer:
 *   { expected, typed, status: 'ok' | 'tone' | 'notone' | 'sound' | 'missing' }
 * 'tone' = right letters, wrong tone number; 'notone' = tone number left off;
 * 'sound' = different letters. extra lists typed syllables that don't belong anywhere.
 */
export function diffTyped(answer, acceptedForms) {
  const typed = tokeniseTyped(answer);
  let best = null;
  for (const form of acceptedForms.filter(Boolean)) {
    const exp = parseJyutping(form).filter((s) => s.tone);
    if (!exp.length) continue;
    const r = alignSyllables(splitRunTogether(typed, exp), exp);
    if (!best || r.cost < best.cost) best = { ...r, form };
  }
  return best ? { form: best.form, rows: best.rows, extra: best.extra } : { form: null, rows: [], extra: typed.map((t) => t.text) };
}

/** "neihou" typed without spaces or tones: split it where it spells consecutive syllables of the answer. */
function splitRunTogether(typed, exp) {
  const out = [];
  for (const t of typed) {
    let done = false;
    if (t.tone == null) {
      for (let a = 0; a < exp.length && !done; a++) {
        let joined = '';
        for (let b = a; b < exp.length; b++) {
          joined += exp[b].base;
          if (joined.length > t.base.length) break;
          if (b > a && joined === t.base) {
            for (const e of exp.slice(a, b + 1)) out.push({ text: e.base, base: e.base, tone: null });
            done = true;
            break;
          }
        }
      }
    }
    if (!done) out.push(t);
  }
  return out;
}

function alignSyllables(typed, exp) {
  const n = typed.length;
  const m = exp.length;
  const sub = (t, e) => (t.base === e.base ? (t.tone === e.tone ? 0 : 0.4) : 1);
  const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      D[i][j] = Math.min(D[i - 1][j - 1] + sub(typed[i - 1], exp[j - 1]), D[i - 1][j] + 1, D[i][j - 1] + 1);
    }
  }
  const rows = [];
  const extra = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + sub(typed[i - 1], exp[j - 1])) {
      const t = typed[i - 1];
      const e = exp[j - 1];
      const status = t.base !== e.base ? 'sound' : t.tone === e.tone ? 'ok' : t.tone == null ? 'notone' : 'tone';
      rows.unshift({ expected: e.text, expectedTone: e.tone, typed: t.text, typedTone: t.tone, status });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || D[i][j] === D[i][j - 1] + 1)) {
      rows.unshift({ expected: exp[j - 1].text, expectedTone: exp[j - 1].tone, typed: null, typedTone: null, status: 'missing' });
      j--;
    } else {
      extra.unshift(typed[i - 1].text);
      i--;
    }
  }
  return { cost: D[n][m], rows, extra };
}
