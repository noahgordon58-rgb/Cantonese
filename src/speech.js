// Tone feedback: compares the learner's pitch with her recording, or with the textbook
// tone shapes when she hasn't recorded the item yet.
//
// Her pitch line is measured on her phone when she records and saved with the recording,
// and the learner's is measured from the raw microphone signal. So tone checking never
// depends on one phone decoding another phone's audio format. Decoding is only a fallback
// for recordings made before pitch lines were saved.

import { decode } from './audio.js';
import { analyse, toSemitones, compareContours, median } from './pitch.js';
import { targetContour } from './tones.js';
import { judgeSyllables } from './syllables.js';
import { audioBlob } from './api.js';
import { baseline, addBaseline } from './store.js';

const refMemo = new Map();

// Once we have heard enough of a voice, pitch is measured against that voice's usual
// level, which lets level tones (1, 3, 6) be told apart. Before that, only shapes are compared.
const BASELINE_MIN = 5;

async function herPitch(item) {
  const stored = item.pitchCareful || item.pitchNatural;
  if (stored && stored.hz && stored.hz.length) return stored;
  const path = item.audioCareful || item.audioNatural;
  if (!path) return null;
  if (!refMemo.has(path)) {
    try {
      const { samples, sampleRate } = await decode(await audioBlob(path));
      const a = analyse(samples, sampleRate);
      refMemo.set(path, { hz: a.hz, median: a.medianHz });
    } catch (e) {
      console.warn('Could not decode her recording for pitch; using textbook tones', e);
      refMemo.set(path, null);
    }
  }
  return refMemo.get(path);
}

const seenRefs = new Set();

async function referenceFor(item) {
  const p = await herPitch(item);
  if (p && p.hz.length >= 5) {
    const key = item.id;
    if (!seenRefs.has(key)) {
      seenRefs.add(key);
      addBaseline('native', p.median || median(p.hz));
    }
    const b = baseline('native');
    const absolute = b.count >= BASELINE_MIN;
    return { source: 'her', st: toSemitones(p.hz, absolute ? b.median : p.median || median(p.hz)), absolute };
  }
  if (item.jyutping) return { source: 'textbook', st: targetContour(item.jyutping), absolute: true };
  return null;
}

/**
 * Analyse an attempt. pcm ({ samples, sampleRate }) is preferred; blob is decoded only if pcm is missing.
 * Returns { verdict: 'perfect'|'close'|'off'|'unclear'|'none', distance, reference, attempt, source }.
 */
export async function assessAttempt(item, blob, pcm) {
  const ref = await referenceFor(item);
  if (!ref) return { verdict: 'none', source: null, reference: [], attempt: [] };
  const raw = pcm && pcm.samples.length ? pcm : await decode(blob);
  const a = analyse(raw.samples, raw.sampleRate);
  const audio = { samples: raw.samples, sampleRate: raw.sampleRate };
  if (a.hz.length < 8) return { verdict: 'unclear', source: ref.source, reference: [], attempt: [], syllables: [], audio };
  const mine = baseline('learner');
  const useMine = mine.count >= BASELINE_MIN;
  const centre = useMine ? mine.median : a.medianHz;
  addBaseline('learner', a.medianHz);
  const shapeOnly = !(useMine && ref.absolute);
  const result = compareContours(toSemitones(a.hz, centre), ref.st, { shapeOnly });
  // Per syllable: always against the textbook shape of each tone (her Jyutping if she corrected it).
  let syllables = [];
  try {
    syllables = item.jyutping ? judgeSyllables(a.frames, item.jyutping, { centreHz: centre, absolute: useMine }) : [];
  } catch (e) {
    console.warn('Per-syllable check failed', e);
  }
  return { ...result, source: ref.source, shapeOnly, medianHz: median(a.hz), syllables, audio };
}

/** Check one syllable said on its own (the "try just this one" retry). */
export function assessSyllable(syllable, pcm) {
  const a = analyse(pcm.samples, pcm.sampleRate);
  if (a.hz.length < 4) return { ok: null, issue: 'unclear', note: "Couldn't hear enough voice. Try again a little louder." };
  const mine = baseline('learner');
  const useMine = mine.count >= BASELINE_MIN;
  const [r] = judgeSyllables(a.frames, syllable, { centreHz: useMine ? mine.median : a.medianHz, absolute: useMine });
  return r;
}

const herSegMemo = new Map();

/**
 * Where each syllable sits in her recording, for "hear just this part".
 * Decodes her recording on this phone; returns null if that isn't possible.
 */
export async function herSyllables(item) {
  const path = item.audioCareful || item.audioNatural;
  if (!path || !item.jyutping) return null;
  const k = `${path}|${item.jyutping}`;
  if (!herSegMemo.has(k)) {
    try {
      const { samples, sampleRate } = await decode(await audioBlob(path));
      const a = analyse(samples, sampleRate);
      herSegMemo.set(k, { audio: { samples, sampleRate }, syllables: judgeSyllables(a.frames, item.jyutping) });
    } catch (e) {
      console.warn('Could not split her recording into syllables', e);
      herSegMemo.set(k, null);
    }
  }
  return herSegMemo.get(k);
}
