// Soft feedback sounds and vibration, synthesised with Web Audio (no files to download).
// Rules: quiet while her recording plays or the mic is recording; never a sound for a miss;
// short and warm rather than flashy. Both can be switched off under You.

import { audioContext, busy } from './audio.js';

const KEY_SOUND = 'cz-sound';
const KEY_BUZZ = 'cz-vibrate';
const voices = new Set();

export const soundOn = () => localStorage.getItem(KEY_SOUND) !== 'off';
export const vibrateOn = () => localStorage.getItem(KEY_BUZZ) !== 'off';
export const setSound = (on) => localStorage.setItem(KEY_SOUND, on ? 'on' : 'off');
export const setVibrate = (on) => localStorage.setItem(KEY_BUZZ, on ? 'on' : 'off');

// Her recording always wins: any feedback sound still ringing is faded out when playback starts.
window.addEventListener('cz-playback', () => {
  for (const g of voices) {
    try {
      const t = g.context.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.04);
    } catch {
      /* already finished */
    }
  }
  voices.clear();
});

/** A soft bell: sine fundamental plus a quiet inharmonic partial, gentle attack, natural decay. */
function bell(ac, out, freq, at, { dur = 0.9, vol = 0.16 } = {}) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  g.connect(out);
  for (const [mult, level, type] of [[1, 1, 'sine'], [2.76, 0.18, 'sine'], [2, 0.12, 'triangle']]) {
    const o = ac.createOscillator();
    const og = ac.createGain();
    o.type = type;
    o.frequency.value = freq * mult;
    og.gain.value = level;
    o.connect(og).connect(g);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
}

function play(build, maxDur) {
  if (!soundOn() || busy()) return;
  let ac;
  try {
    ac = audioContext();
  } catch {
    return;
  }
  const master = ac.createGain();
  master.gain.value = 1;
  master.connect(ac.destination);
  voices.add(master);
  build(ac, master, ac.currentTime + 0.01);
  setTimeout(() => {
    voices.delete(master);
    try {
      master.disconnect();
    } catch {
      /* fine */
    }
  }, (maxDur + 0.3) * 1000);
}

function buzz(pattern) {
  if (vibrateOn() && navigator.vibrate) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* not supported */
    }
  }
}

// Notes of the major pentatonic, which suits the look and never sounds "wrong" together.
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98 };

/** A light wooden tap for ordinary button presses. */
export function tap() {
  play((ac, out, t) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1400, t);
    o.frequency.exponentialRampToValueAtTime(700, t + 0.03);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.06);
  }, 0.06);
}

/** "Perfect" or right: two rising bell notes. */
export function good() {
  play((ac, out, t) => {
    bell(ac, out, N.G5, t, { dur: 0.7, vol: 0.13 });
    bell(ac, out, N.D6, t + 0.09, { dur: 0.9, vol: 0.13 });
  }, 1);
  buzz(12);
}

/** "Close": one gentle, slightly lower note. Encouraging, not a reward and not a buzzer. */
export function close() {
  play((ac, out, t) => bell(ac, out, N.E5, t, { dur: 0.6, vol: 0.1 }), 0.6);
  buzz(8);
}

/** End of a session: a short rising run. */
export function complete() {
  play((ac, out, t) => {
    [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => bell(ac, out, f, t + i * 0.11, { dur: 1.1, vol: 0.11 }));
  }, 1.5);
  buzz([15, 60, 15]);
}

/** A skill reaching a new tier: a fuller run with a soft shimmer on top. */
export function tierUp() {
  play((ac, out, t) => {
    [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6].forEach((f, i) => bell(ac, out, f, t + i * 0.09, { dur: 1.2, vol: 0.1 }));
    [N.E6, N.G6].forEach((f, i) => bell(ac, out, f, t + 0.6 + i * 0.12, { dur: 1.6, vol: 0.06 }));
  }, 2.3);
  buzz([20, 50, 20, 50, 40]);
}

/** Taps on every ordinary button, set up once. Play, record and answer buttons have their own sounds or stay silent. */
export function installTaps(root = document) {
  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .chip, .tab, .toggle, .icon-btn');
    if (!b || b.disabled || b.matches('.btn-round, .i-play, .rec-btn, .no-tap')) return;
    tap();
  }, { passive: true });
}
