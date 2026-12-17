import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spell, spellPhrase, spellByRule, checkEasy, diffEasy, showJp, SPELLINGS } from '../src/spelling.js';

test('uses Noah\'s own spelling per syllable', () => {
  assert.equal(spellPhrase('ngo5 oi3 nei5'), 'or oi lay');
  assert.equal(spell('cat'), 'tsat'); // 七: his choice, not a "ch" rule
  assert.equal(spell('daai'), 'die');
  assert.equal(spell('gaai'), 'guy');
  assert.equal(spellPhrase('sik6 zo2 faan6 mei6 aa3'), 'sik jaw faan may ah');
});

test('every listed spelling is plain letters', () => {
  for (const [k, v] of Object.entries(SPELLINGS)) assert.match(v, /^[a-z]+$/, k);
  assert.ok(Object.keys(SPELLINGS).length >= 300);
});

test('syllables not in the list follow his patterns', () => {
  assert.equal(spellByRule('cyun'), 'tsune');
  assert.equal(spellByRule('ngoi'), 'oi');
  assert.equal(spellByRule('nau'), 'lau');
  assert.equal(spell('m'), 'mm');
  assert.equal(spell('xyz'), 'xyz');
});

test('Valerie keeps Jyutping', () => {
  assert.equal(showJp('nei5 hou2', { textbook: true }), 'nei5 hou2');
  assert.equal(showJp('nei5 hou2'), 'lay hoe');
});

test('typed answers: his spelling, any spacing, no tones; toneless Jyutping also counts', () => {
  assert.equal(checkEasy('Or oi lay', ['ngo5 oi3 nei5']), 'exact');
  assert.equal(checkEasy('oroilay', ['ngo5 oi3 nei5']), 'exact');
  assert.equal(checkEasy('ngo oi nei', ['ngo5 oi3 nei5']), 'exact');
  assert.equal(checkEasy('or oi may', ['ngo5 oi3 nei5']), 'wrong');
  assert.equal(checkEasy('', ['ngo5 oi3 nei5']), 'wrong');
});

test('diff pinpoints the wrong syllable', () => {
  const d = diffEasy('or oi may', ['ngo5 oi3 nei5']);
  assert.deepEqual(d.rows.map((r) => r.status), ['ok', 'ok', 'sound']);
  assert.equal(d.rows[2].expected, 'lay');
  const run = diffEasy('oroi', ['ngo5 oi3 nei5']);
  assert.deepEqual(run.rows.map((r) => r.status), ['ok', 'ok', 'missing']);
});
