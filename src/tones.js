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
