// Parses a pasted or uploaded word list into { english, soundalike, hanzi, jyutping } rows.
// Pure function, testable in Node.

const HAN = /\p{Script=Han}/u;
const JYUTPING = /^([a-z]+[1-6])(\s*[a-z]+[1-6])*$/i;

const HEADER_NAMES = {
  english: ['english', 'meaning', 'translation', 'en', 'word'],
  soundalike: ['soundalike', 'sound-alike', 'sound alike', 'sounds like', 'my version', 'mnemonic', 'my english', 'how i remember'],
  hanzi: ['characters', 'character', 'chinese', 'hanzi', 'cantonese', 'traditional'],
  jyutping: ['jyutping', 'romanisation', 'romanization', 'pronunciation', 'pinyin'],
  note: ['note', 'notes', 'comment'],
};

function splitLine(line, delim) {
  if (delim !== ',') return line.split(delim).map((s) => s.trim());
  // CSV with quotes.
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}

function pickDelimiter(lines) {
  const candidates = ['\t', ',', ';', ' - ', ' = ', ' – ', ':'];
  let best = null;
  let bestScore = 0;
  for (const d of candidates) {
    const hits = lines.filter((l) => l.includes(d)).length;
    if (hits > bestScore) { best = d; bestScore = hits; }
  }
  return best || '\t';
}

function headerMap(cells) {
  const map = {};
  cells.forEach((c, i) => {
    const name = c.toLowerCase().replace(/[^a-z\s-]/g, '').trim();
    for (const [field, names] of Object.entries(HEADER_NAMES)) if (map[field] == null && names.includes(name)) map[field] = i;
  });
  return Object.keys(map).length >= 2 ? map : null;
}

/** Without a header: characters and Jyutping are recognisable; the first plain text is English, the next the sound-alike. */
function guessRow(cells) {
  const row = {};
  const plain = [];
  for (const c of cells) {
    if (!c) continue;
    if (!row.hanzi && HAN.test(c)) row.hanzi = c;
    else if (!row.jyutping && JYUTPING.test(c)) row.jyutping = c.toLowerCase();
    else plain.push(c);
  }
  row.english = plain[0] || '';
  row.soundalike = plain[1] || '';
  return row;
}

export function parseWordList(text) {
  const lines = (text || '').replace(/^﻿/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const delim = pickDelimiter(lines.slice(0, 20));
  const first = splitLine(lines[0], delim);
  const map = headerMap(first);
  const body = map ? lines.slice(1) : lines;
  const rows = [];
  for (const line of body) {
    const cells = splitLine(line, delim);
    let row;
    if (map) {
      row = {};
      for (const [field, i] of Object.entries(map)) row[field] = (cells[i] || '').trim();
    } else {
      row = guessRow(cells);
    }
    if (row.english || row.hanzi) {
      const out = { english: row.english || '', soundalike: row.soundalike || '', hanzi: row.hanzi || '', jyutping: row.jyutping || '' };
      if (row.note) out.note = row.note;
      rows.push(out);
    }
  }
  return rows;
}
