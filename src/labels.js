// Gradually-Cantonese interface. Pure functions, testable in Node.
//
// Every interface label is backed by a real syllabus item (topic "ui", plus t08-007 for the
// family topic). A label shows English, then Jyutping once its item is learnt for speaking or
// listening, then traditional characters once it is learnt for reading. Learning triggers the
// switch, never time. Important or destructive buttons (Sign out) switch last.

export const LABELS = {
  'skill:listening': 'Listening',
  'skill:speaking': 'Speaking',
  'skill:reading': 'Reading',
  'skill:typing': 'Typing',
  'skill:writing': 'Writing',
  'tab:today': 'Today',
  'tab:topics': 'Topics',
  'tab:words': 'Words',
  'tab:you': 'You',
  'tab:vocab': 'Vocab',
  'action:practise': 'Practise',
  'action:start': 'Start',
  'action:continue': 'Continue',
  'action:done': 'Done',
  'action:signout': 'Sign out',
  'focus:recap': 'Recap',
  'focus:mix': 'Mix',
  'focus:new': 'New',
  'focus:struggling': 'Struggling',
};

// Switch last: these need the word well known (stage 4, about a fortnight) in both speaking and reading.
export const IMPORTANT = new Set(['action:signout']);

// "Learnt" = remembered across at least a day (stage 2). Important labels: stage 4.
export const LEARNT_STAGE = 2;
export const IMPORTANT_STAGE = 4;

/** Map label key -> item, from the items that carry a uiLabel. */
export function labelIndex(model) {
  const m = new Map();
  for (const i of model.items) if (i.uiLabel && !i.retired) m.set(i.uiLabel, i);
  return m;
}

/** 'en' | 'jp' | 'zh' for one label. best: Map `${id}|${skill}` -> best stage. */
export function labelForm(item, best, important = false) {
  if (!item) return 'en';
  const need = important ? IMPORTANT_STAGE : LEARNT_STAGE;
  const b = (s) => best.get(`${item.id}|${s}`) || 0;
  const heard = important ? b('speaking') : Math.max(b('speaking'), b('listening'));
  if (heard < need) return 'en';
  if (item.hanzi && b('reading') >= need) return 'zh';
  return item.jyutping ? 'jp' : 'en';
}

/** The text a label shows: { form, text, english }. */
export function labelText(key, english, index, best) {
  const item = index.get(key);
  const en = english || LABELS[key] || key;
  const form = labelForm(item, best, IMPORTANT.has(key));
  if (form === 'zh') return { form, text: item.hanzi.replace(/[。！？，、…\s]/g, ''), english: en };
  if (form === 'jp') return { form, text: item.jyutping, english: en };
  return { form, text: en, english: en };
}
