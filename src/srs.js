// Spaced repetition and progress maths. Pure functions, testable in Node.
//
// Each (item, skill) pair has a state:
//   { stage, due, reps, lapses, last, introduced }
// stage drives scheduling and can go down after a miss.
// best (best_stage) is the highest stage ever reached and NEVER goes down:
// the progress bars are built from it, so progress shown to the learner never drops.

export const SKILLS = ['listening', 'speaking', 'reading', 'typing', 'writing'];

export const SKILL_LABELS = {
  listening: 'Listening',
  speaking: 'Speaking',
  reading: 'Reading',
  typing: 'Typing',
  writing: 'Writing',
  vocab: 'Vocab',
};

// The Vocab section (0.4.0) keeps its own spaced-repetition state per sentence under this skill.
// It is deliberately not in SKILLS: Daily 15 and the five skill bars stay as they are.
export const VOCAB_SKILL = 'vocab';

const DAY = 24 * 60 * 60 * 1000;

// Days until the next review after reaching each stage.
export const INTERVAL_DAYS = [0, 1, 3, 7, 16, 35, 75, 160, 365];
export const MAX_STAGE = INTERVAL_DAYS.length - 1;
// Stage at which an item counts as fully learnt for the progress bar (survived about a month).
export const MASTERY_STAGE = 5;

export function newState(now) {
  return { stage: 0, due: now, reps: 0, lapses: 0, last: null, introduced: true };
}

/**
 * Apply one answer.
 * result: 'good' (right, tone right), 'close' (right sounds, tone not yet right),
 *         'again' (missed).
 * Practising an item before it is due never moves it up a stage, so cramming
 * cannot inflate progress; a miss still brings it back sooner.
 * Returns { state, best }.
 */
export function applyResult(prev, prevBest, result, now) {
  const s = prev ? { ...prev } : newState(now);
  let best = prevBest || 0;
  const isDue = !prev || s.due <= now || s.stage === 0;
  s.reps += 1;
  s.last = now;
  s.introduced = true;
  // For the Struggling focus: what happened last time, and how many "close" results in a row.
  s.lastResult = result;
  s.closeRun = result === 'close' ? (s.closeRun || 0) + 1 : 0;
  if (result === 'good') delete s.flagged;

  if (result === 'good') {
    if (isDue) {
      s.stage = Math.min(MAX_STAGE, s.stage + 1);
      s.due = now + INTERVAL_DAYS[s.stage] * DAY;
    }
  } else if (result === 'close') {
    // Keep it in regular review until the tone is right: back tomorrow, no stage change.
    s.due = Math.min(s.due, now + DAY);
    if (isDue) s.due = now + DAY;
  } else {
    s.lapses += 1;
    s.stage = Math.max(0, s.stage - 2);
    s.due = now + 10 * 60 * 1000; // can come back later in the same session
  }
  best = Math.max(best, s.stage);
  return { state: s, best };
}

/** Item contribution to the progress bar, 0..1, from best stage. */
export function mastery(best) {
  return Math.min(best || 0, MASTERY_STAGE) / MASTERY_STAGE;
}

/** How urgent a due review is (higher = sooner). */
export function urgency(state, now) {
  const interval = Math.max(INTERVAL_DAYS[state.stage] * DAY, 10 * 60 * 1000);
  const overdue = (now - state.due) / interval;
  return overdue + state.lapses * 0.3 + (state.stage <= 1 ? 0.5 : 0);
}

/**
 * True if an item needs extra work in a skill: the last answer was a miss or a tone "close",
 * or it was flagged
 * (e.g. Valerie didn't understand the phrase of the day). Answering it right clears it.
 */
export function isStruggling(state, best = 0) {
  if (!state) return false;
  if (state.flagged) return true;
  if (state.lastResult) return state.lastResult === 'again' || state.lastResult === 'close';
  // Answers saved before 0.3.0 have no lastResult: fall back to "a miss it hasn't recovered from".
  return (state.lapses || 0) > 0 && state.stage < (best || 0);
}
