// Stop recording by itself once the speaker has finished (0.6.0). Pure, testable in Node.
//
// Fed one loudness value (RMS of a block of microphone samples) at a time. It learns the room's
// background level from the quietest blocks, counts as speech anything clearly above that, and
// says "stop" once there has been some speech followed by a stretch of quiet. If nobody speaks at
// all it gives up after a while, so a forgotten recording doesn't run to the time limit.

/**
 * opts.silenceMs: quiet needed after speech before stopping (default 1300 ms).
 * opts.minSpeechMs: speech needed before quiet can end it (default 250 ms), so a cough or a
 *   tap on the phone doesn't count as having spoken.
 * opts.noSpeechMs: give up if nothing is said within this long (default 7000 ms; 0 = never).
 * Returns { push(rms, ms) -> 'stop' | null, heardSpeech() }.
 */
export function silenceDetector({ silenceMs = 1300, minSpeechMs = 250, noSpeechMs = 7000 } = {}) {
  let elapsed = 0;
  let floor = null; // background level, tracked slowly upwards and quickly downwards
  let speech = 0;
  let quiet = 0;
  let stopped = false;
  return {
    push(rms, ms) {
      if (stopped) return 'stop';
      elapsed += ms;
      const level = Math.max(rms, 1e-5);
      if (floor === null) floor = level;
      else if (level < floor) floor = floor * 0.6 + level * 0.4;
      else floor = Math.min(floor * 1.02, floor + (level - floor) * 0.02);
      // Speech is clearly above the room, and above a fixed minimum so a silent room with an
      // almost-zero floor doesn't count breathing as talking.
      const speakAt = Math.max(0.015, floor * 3);
      const quietAt = Math.max(0.01, floor * 2);
      if (level >= speakAt) {
        speech += ms;
        quiet = 0;
      } else if (level < quietAt) {
        quiet += ms;
      } else {
        // In between (trailing breath, a soft final particle): neither ends nor extends speech.
        quiet += ms / 2;
      }
      if (speech >= minSpeechMs && quiet >= silenceMs) stopped = true;
      else if (noSpeechMs && speech < minSpeechMs && elapsed >= noSpeechMs) stopped = true;
      return stopped ? 'stop' : null;
    },
    heardSpeech: () => speech >= minSpeechMs,
  };
}

/** Root-mean-square loudness of a block of samples. */
export function rms(samples) {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return samples.length ? Math.sqrt(sum / samples.length) : 0;
}
