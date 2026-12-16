// Pitch tracking and contour comparison. Pure maths on Float32Arrays, no browser APIs.
//
// 1. yinPitchTrack: fundamental frequency per 10 ms frame (YIN, de Cheveigné & Kawahara, 2002).
// 2. toContour: voiced frames only, in semitones relative to a reference pitch.
// 3. compareContours: dynamic time warping, then mean absolute difference in semitones.

export const PITCH_CONFIG = {
  targetRate: 16000,
  frameMs: 10,
  windowMs: 40,
  minHz: 70,
  maxHz: 500,
  yinThreshold: 0.15,
  silenceRms: 0.012, // frames quieter than this (relative to the loudest frame) are ignored
  // Verdict thresholds in semitones. NOT yet tuned on real voices: see KNOWN_ISSUES.md.
  perfectBelow: 1.5,
  closeBelow: 3.0,
  // If the reference clearly moves (range above this, in semitones) and the attempt moves
  // the opposite way (correlation below oppositeBelow), the tone is wrong whatever the distance.
  movingRange: 2.0,
  oppositeBelow: -0.2,
};

/** Average-and-decimate to roughly targetRate. Good enough for pitch below 500 Hz. */
export function downsample(samples, sampleRate, targetRate = PITCH_CONFIG.targetRate) {
  const factor = Math.max(1, Math.floor(sampleRate / targetRate));
  if (factor === 1) return { samples, sampleRate };
  const out = new Float32Array(Math.floor(samples.length / factor));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let j = 0; j < factor; j++) s += samples[i * factor + j];
    out[i] = s / factor;
  }
  return { samples: out, sampleRate: sampleRate / factor };
}

/** Returns an array of { t, hz, rms } per frame; hz is 0 when unvoiced or silent. */
export function yinPitchTrack(input, inputRate, cfg = PITCH_CONFIG) {
  const { samples, sampleRate } = downsample(input, inputRate, cfg.targetRate);
  const hop = Math.round((sampleRate * cfg.frameMs) / 1000);
  const win = Math.round((sampleRate * cfg.windowMs) / 1000);
  const tauMin = Math.floor(sampleRate / cfg.maxHz);
  const tauMax = Math.min(Math.ceil(sampleRate / cfg.minHz), win - 1);
  const frames = [];
  let peakRms = 0;
  const d = new Float32Array(tauMax + 1);

  for (let start = 0; start + win + tauMax < samples.length; start += hop) {
    let energy = 0;
    for (let i = 0; i < win; i++) energy += samples[start + i] * samples[start + i];
    const rms = Math.sqrt(energy / win);
    peakRms = Math.max(peakRms, rms);

    // Difference function.
    for (let tau = 1; tau <= tauMax; tau++) {
      let sum = 0;
      for (let i = 0; i < win; i++) {
        const diff = samples[start + i] - samples[start + i + tau];
        sum += diff * diff;
      }
      d[tau] = sum;
    }
    // Cumulative mean normalised difference, then absolute threshold.
    let running = 0;
    let tauEst = -1;
    d[0] = 1;
    for (let tau = 1; tau <= tauMax; tau++) {
      running += d[tau];
      d[tau] = running > 0 ? (d[tau] * tau) / running : 1;
    }
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (d[tau] < cfg.yinThreshold) {
        while (tau + 1 <= tauMax && d[tau + 1] < d[tau]) tau++;
        tauEst = tau;
        break;
      }
    }
    let hz = 0;
    if (tauEst > 0) {
      // Parabolic interpolation for sub-sample accuracy.
      const x0 = tauEst > 1 ? d[tauEst - 1] : d[tauEst];
      const x2 = tauEst < tauMax ? d[tauEst + 1] : d[tauEst];
      const denom = 2 * (2 * d[tauEst] - x2 - x0);
      const shift = denom !== 0 ? (x2 - x0) / denom : 0;
      hz = sampleRate / (tauEst + shift);
    }
    frames.push({ t: start / sampleRate, hz, rms });
  }
  // Silence gate relative to the loudest frame, so quiet rooms and loud phones both work.
  const gate = Math.max(cfg.silenceRms * 0.2, peakRms * 0.08);
  for (const f of frames) if (f.rms < gate) f.hz = 0;
  return removeOctaveJumps(frames);
}

/** Pitch trackers sometimes jump an octave for one or two frames. Fold those back. */
function removeOctaveJumps(frames) {
  const voiced = frames.filter((f) => f.hz > 0).map((f) => f.hz);
  if (voiced.length < 3) return frames;
  const med = median(voiced);
  for (const f of frames) {
    if (!f.hz) continue;
    if (f.hz > med * 1.8) f.hz /= 2;
    else if (f.hz < med / 1.8) f.hz *= 2;
  }
  // Median-of-3 smoothing over voiced runs.
  const out = frames.map((f) => ({ ...f }));
  for (let i = 1; i < frames.length - 1; i++) {
    const a = frames[i - 1].hz, b = frames[i].hz, c = frames[i + 1].hz;
    if (a && b && c) out[i].hz = median([a, b, c]);
  }
  return out;
}

export function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Voiced pitch values (Hz) from a track, with isolated blips under 3 frames removed. */
export function voicedHz(frames) {
  const out = [];
  let run = [];
  const flush = () => {
    if (run.length >= 3) out.push(...run);
    run = [];
  };
  for (const f of frames) {
    if (f.hz > 0) run.push(f.hz);
    else flush();
  }
  flush();
  return out;
}

/** Convert Hz to semitones relative to refHz. */
export function toSemitones(hzList, refHz) {
  return hzList.map((hz) => 12 * Math.log2(hz / refHz));
}

/** Resample a sequence to n points by linear interpolation. */
export function resample(seq, n) {
  if (!seq.length) return [];
  if (seq.length === 1) return Array(n).fill(seq[0]);
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const pos = (i * (seq.length - 1)) / (n - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(seq.length - 1, lo + 1);
    out[i] = seq[lo] + (seq[hi] - seq[lo]) * (pos - lo);
  }
  return out;
}

/**
 * Dynamic time warping alignment. Returns the matched index pairs [[i, j], ...] from start to end,
 * used to find where each syllable sits in a recording.
 */
export function dtwPath(a, b, band = 0.3) {
  const n = a.length, m = b.length;
  if (!n || !m) return [];
  const w = Math.max(Math.ceil(Math.max(n, m) * band), Math.abs(n - m) + 1);
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
  D[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    const centre = Math.round((i * m) / n);
    for (let j = Math.max(1, centre - w); j <= Math.min(m, centre + w); j++) {
      D[i][j] = Math.abs(a[i - 1] - b[j - 1]) + Math.min(D[i - 1][j - 1], D[i - 1][j], D[i][j - 1]);
    }
  }
  const path = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1]);
    const diag = D[i - 1][j - 1], up = D[i - 1][j], left = D[i][j - 1];
    if (diag <= up && diag <= left) { i--; j--; }
    else if (up <= left) i--;
    else j--;
  }
  return path.reverse();
}

/** Dynamic time warping with a band constraint. Returns mean absolute difference along the path. */
export function dtwDistance(a, b, band = 0.25) {
  const n = a.length, m = b.length;
  if (!n || !m) return Infinity;
  const w = Math.max(Math.ceil(Math.max(n, m) * band), Math.abs(n - m) + 1);
  const INF = Infinity;
  let prev = new Float64Array(m + 1).fill(INF);
  let prevLen = new Float64Array(m + 1).fill(0);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    const cur = new Float64Array(m + 1).fill(INF);
    const curLen = new Float64Array(m + 1).fill(0);
    const centre = Math.round((i * m) / n);
    const jFrom = Math.max(1, centre - w), jTo = Math.min(m, centre + w);
    for (let j = jFrom; j <= jTo; j++) {
      const cost = Math.abs(a[i - 1] - b[j - 1]);
      let best = prev[j - 1], len = prevLen[j - 1];
      if (prev[j] < best) { best = prev[j]; len = prevLen[j]; }
      if (cur[j - 1] < best) { best = cur[j - 1]; len = curLen[j - 1]; }
      cur[j] = best + cost;
      curLen[j] = len + 1;
    }
    prev = cur;
    prevLen = curLen;
  }
  return prev[m] === INF ? Infinity : prev[m] / prevLen[m];
}

const N_POINTS = 60;

/**
 * Compare a learner attempt with a reference.
 * attemptSt / referenceSt: semitone sequences already relative to each speaker's own centre.
 * shapeOnly: when no voice-range baseline is known, compare shapes only (both mean-centred).
 * Returns { distance, verdict: 'perfect' | 'close' | 'off', attempt, reference } (resampled for drawing).
 */
export function compareContours(attemptSt, referenceSt, { shapeOnly = false, cfg = PITCH_CONFIG } = {}) {
  if (attemptSt.length < 5 || referenceSt.length < 2) {
    return { distance: Infinity, verdict: 'unclear', attempt: [], reference: [] };
  }
  let att = resample(attemptSt, N_POINTS);
  let ref = resample(referenceSt, N_POINTS);
  if (shapeOnly) {
    const ma = mean(att), mr = mean(ref);
    att = att.map((v) => v - ma);
    ref = ref.map((v) => v - mr);
  }
  const distance = dtwDistance(att, ref);
  let verdict = distance < cfg.perfectBelow ? 'perfect' : distance < cfg.closeBelow ? 'close' : 'off';
  const refRange = Math.max(...ref) - Math.min(...ref);
  if (refRange > cfg.movingRange && correlation(att, ref) < cfg.oppositeBelow) verdict = 'off';
  return { distance, verdict, attempt: att, reference: ref };
}

export function correlation(a, b) {
  const ma = mean(a), mb = mean(b);
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

export function mean(arr) {
  return arr.reduce((s, v) => s + v, 0) / (arr.length || 1);
}

/**
 * Full analysis of one recording: returns { hz: voiced Hz list, medianHz, voicedSeconds, frames }.
 * frames (with times) are kept for per-syllable feedback.
 */
export function analyse(samples, sampleRate, cfg = PITCH_CONFIG) {
  const frames = yinPitchTrack(samples, sampleRate, cfg);
  const hz = voicedHz(frames);
  return { hz, medianHz: median(hz), voicedSeconds: (hz.length * cfg.frameMs) / 1000, frames };
}
