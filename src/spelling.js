// Noah's own spelling of Cantonese ("easy spelling"), shown in place of Jyutping.
//
// Jyutping stays the stored form everywhere (tone checks, Valerie's corrections, the syllabus);
// this module only changes what the learner reads and types. Tones are not written: the pitch
// line above each syllable shows them.
//
// SPELLINGS: one entry per syllable (without tone), chosen by Noah on 17 Dec 2026, syllable by
// syllable, because the same Jyutping letter doesn't sound the same to him before every vowel
// (c is "ts" in 七 tsat but "ch" in 沖 chong). Syllables not in the list (new content) are spelt
// by spellByRule(), which follows the patterns in his choices. To change a spelling, edit the
// list; nothing is stored per user, so progress is never affected. Noah asked (17 Dec) never to
// see the textbook spelling, so there is no switch; Valerie's side still shows Jyutping.

export const SPELLINGS = {
  aa: "ah",
  aai: "ie",
  aan: "aan",
  au: "ao",
  baa: "ba",
  baai: "bie",
  baak: "bac",
  baan: "baan",
  baat: "bat",
  baau: "bao",
  bat: "but",
  bei: "bay",
  beng: "beng",
  bin: "bean",
  bing: "bing",
  bit: "beet",
  bo: "boh",
  bok: "bok",
  bong: "bong",
  bou: "bow",
  bui: "bui",
  bun: "boon",
  caa: "tsa",
  caam: "tsaam",
  caan: "tsaan",
  caang: "tsang",
  caat: "tsaad",
  cai: "tsai",
  cam: "tsum",
  can: "tsun",
  cat: "tsat",
  cau: "tsau",
  ce: "tseh",
  ceng: "cheng",
  ceoi: "cheoo",
  ceot: "chut",
  ci: "tsi",
  cin: "tseen",
  cing: "tsing",
  ciu: "tsiu",
  co: "tsor",
  coeng: "tsurng",
  coi: "choi",
  cong: "chong",
  cou: "cho",
  cung: "chong",
  cyun: "tsune",
  daa: "da",
  daai: "die",
  daam: "daam",
  daan: "dan",
  daap: "daap",
  daat: "dat",
  dai: "dai",
  dak: "duk",
  dang: "dung",
  dat: "dut",
  dau: "dao",
  dei: "day",
  deoi: "deoo",
  di: "dee",
  dik: "dik",
  dim: "deem",
  din: "deen",
  ding: "ding",
  dip: "deep",
  do: "doh",
  doi: "doi",
  dong: "dong",
  dou: "doe",
  duk: "dok",
  dung: "dong",
  dyun: "dune",
  faa: "faa",
  faai: "faai",
  faan: "faan",
  faat: "faad",
  fan: "fun",
  fe: "feh",
  fei: "fay",
  fong: "fong",
  fu: "fu",
  fuk: "fok",
  fung: "fong",
  gaa: "ga",
  gaai: "guy",
  gaan: "gaan",
  gaap: "gaap",
  gaau: "gau",
  gai: "gai",
  gam: "gum",
  gan: "gun",
  gang: "gung",
  gau: "gau",
  ge: "ge",
  gei: "gay",
  geng: "geng",
  geoi: "geoo",
  gik: "gik",
  gin: "geen",
  ging: "ging",
  git: "geet",
  giu: "giu",
  go: "goh",
  goek: "gurk",
  goi: "goy",
  gok: "gok",
  gon: "gone",
  gong: "gong",
  gou: "go",
  gu: "gu",
  gui: "gui",
  guk: "gok",
  gung: "gong",
  gwaa: "gua",
  gwaai: "gwie",
  gwai: "gwai",
  gwo: "guo",
  gwok: "gwok",
  gwong: "gwong",
  haa: "ha",
  haai: "hie",
  haak: "haac",
  haam: "haam",
  haan: "haan",
  haang: "hung",
  haap: "haap",
  hai: "hai",
  hak: "huk",
  han: "hun",
  hang: "hung",
  hap: "hup",
  hau: "hao",
  hei: "hay",
  heoi: "heoo",
  hing: "hing",
  ho: "hor",
  hoeng: "herng",
  hoi: "hoi",
  hok: "hoc",
  hong: "hong",
  hot: "hort",
  hou: "hoe",
  hung: "hong",
  jaa: "ya",
  jam: "yum",
  jan: "yun",
  jap: "yub",
  jat: "yut",
  jau: "yau",
  je: "yeah",
  ji: "yee",
  jik: "yik",
  jim: "yeem",
  jin: "yin",
  jing: "ying",
  jip: "yeep",
  jit: "yeet",
  jiu: "yiu",
  joek: "yurk",
  joeng: "yurng",
  juk: "yok",
  jung: "yong",
  jyu: "yu",
  jyun: "yoon",
  jyut: "yood",
  kaat: "kat",
  kan: "gun",
  kau: "kau",
  kei: "k",
  kek: "kek",
  keoi: "keoo",
  king: "king",
  laa: "la",
  laam: "laam",
  laang: "lang",
  laap: "laap",
  laat: "laat",
  lai: "lay",
  lau: "lau",
  lei: "lay",
  lek: "lek",
  leng: "leng",
  leoi: "leoo",
  lin: "leen",
  ling: "ling",
  liu: "liu",
  lo: "law",
  loeng: "lurng",
  loi: "loy",
  lok: "lok",
  long: "long",
  lou: "lo",
  luk: "look",
  m: "mm",
  maa: "maa",
  maai: "mai",
  maan: "maan",
  maau: "mao",
  mai: "mai",
  mak: "muk",
  man: "mun",
  mat: "mud",
  me: "meh",
  mei: "may",
  meng: "meng",
  min: "meen",
  ming: "ming",
  miu: "miu",
  mo: "morh",
  mong: "mong",
  mou: "mo",
  mui: "mui",
  mun: "moon",
  mung: "mong",
  naai: "lai",
  naam: "lam",
  naan: "laan",
  nam: "lum",
  nang: "lung",
  nap: "lup",
  nau: "lau",
  ne: "le",
  nei: "lay",
  neoi: "leoo",
  ng: "ng",
  ngaa: "ah",
  ngaam: "arm",
  ngaan: "ngan",
  ngaang: "ang",
  ngau: "ngau",
  ngo: "or",
  ngoi: "oi",
  ngok: "ok",
  ni: "lee",
  nin: "neen",
  ning: "ling",
  noeng: "lurng",
  noi: "loi",
  nou: "low",
  o: "or",
  oi: "oi",
  on: "one",
  ou: "o",
  paai: "pie",
  paau: "pao",
  pang: "pung",
  pei: "pay",
  peng: "peng",
  ping: "ping",
  po: "paw",
  saai: "sigh",
  saam: "saam",
  saan: "saan",
  saang: "sung",
  saap: "saap",
  sai: "siee",
  sam: "sum",
  san: "sun",
  sang: "sung",
  sap: "sup",
  sat: "sud",
  sau: "sau",
  se: "seh",
  sei: "say",
  sek: "sec",
  seng: "seng",
  seoi: "seoo",
  seon: "sun",
  si: "see",
  sik: "sik",
  sin: "seen",
  sing: "sing",
  siu: "siu",
  so: "saw",
  soeng: "surng",
  sou: "so",
  suk: "sok",
  sung: "song",
  syu: "syu",
  syun: "sune",
  taai: "tie",
  tai: "tie",
  tau: "tau",
  teng: "teng",
  teoi: "teoo",
  tim: "teem",
  tin: "teen",
  ting: "ting",
  tit: "teet",
  tiu: "tiu",
  toi: "toi",
  tong: "tong",
  tou: "toe",
  tung: "tong",
  uk: "ok",
  waa: "waa",
  waai: "wie",
  waak: "waak",
  waan: "woon",
  wai: "wai",
  wan: "wun",
  wo: "woh",
  wong: "wong",
  wu: "wu",
  wui: "wui",
  wun: "woon",
  zaa: "zaa",
  zaam: "zaam",
  zaap: "zaap",
  zai: "zai",
  zam: "zum",
  zan: "zun",
  zap: "zup",
  zau: "zau",
  ze: "zeh",
  zek: "zek",
  zeng: "zeng",
  zeoi: "jeoo",
  zi: "zee",
  zik: "zik",
  zin: "zeen",
  zing: "jing",
  zit: "zeet",
  ziu: "ziu",
  zo: "jaw",
  zoeng: "jurng",
  zoi: "zoi",
  zok: "zok",
  zou: "jo",
  zuk: "zok",
  zung: "jong",
  zyu: "ju",
  zyun: "june"
};

// Patterns from his answers, for syllables he hasn't seen yet.
const INITIALS = { b: 'b', p: 'p', m: 'm', f: 'f', d: 'd', t: 't', n: 'l', l: 'l', g: 'g', k: 'k', ng: '', h: 'h', gw: 'gw', kw: 'kw', w: 'w', j: 'y', z: 'z', c: 'ts', s: 's' };
const FINALS = {
  aa: 'a', aai: 'ie', aau: 'ao', aam: 'aam', aan: 'aan', aang: 'ang', aap: 'aap', aat: 'at', aak: 'ac',
  ai: 'ai', au: 'au', am: 'um', an: 'un', ang: 'ung', ap: 'up', at: 'ut', ak: 'uk',
  e: 'eh', ei: 'ay', eu: 'eu', em: 'em', eng: 'eng', ep: 'ep', ek: 'ek',
  i: 'ee', iu: 'iu', im: 'eem', in: 'een', ing: 'ing', ip: 'eep', it: 'eet', ik: 'ik',
  o: 'or', oi: 'oi', ou: 'o', on: 'one', ong: 'ong', ot: 'ot', ok: 'ok',
  oe: 'ur', oeng: 'urng', oek: 'urk', eoi: 'eoo', eon: 'un', eot: 'ut',
  u: 'u', ui: 'ui', un: 'oon', ung: 'ong', ut: 'oot', uk: 'ok',
  yu: 'yu', yun: 'une', yut: 'ood',
};
const SYL = /^(ng|gw|kw|[bpmfdtnlgkhzcsjw])?([a-z]+)$/;

export function spellByRule(base) {
  if (base === 'm') return 'mm';
  if (base === 'ng') return 'ng';
  const m = SYL.exec(base);
  if (!m) return base;
  let fin = m[2];
  let ini = m[1] || '';
  if (!FINALS[fin] && FINALS[ini + fin]) { fin = ini + fin; ini = ''; }
  if (!FINALS[fin]) return base;
  let a = INITIALS[ini] ?? ini;
  const b = FINALS[fin];
  if (a && a[a.length - 1] === b[0]) a = a.slice(0, -1);
  return a + b;
}

/** One syllable without tone ("nei") -> Noah's spelling ("lay"). */
export function spell(base) {
  const b = String(base || '').toLowerCase();
  if (!/^[a-z]+$/.test(b)) return base;
  return SPELLINGS[b] ?? spellByRule(b);
}

/** A Jyutping string ("nei5 hou2") -> easy spelling ("lay ho"), keeping punctuation-free word gaps. */
export function spellPhrase(jyutping) {
  if (!jyutping) return jyutping;
  return String(jyutping)
    .toLowerCase()
    .replace(/[^a-z1-6\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => spell(t.replace(/[1-6]$/, '')))
    .join(' ');
}

/** What a reader sees for a Jyutping string: the easy spelling, or Jyutping itself on Valerie's side. */
export function showJp(jyutping, { textbook = false } = {}) {
  return textbook ? jyutping : spellPhrase(jyutping);
}

/** Typed answer in easy spelling: compares without spaces, tones or case. Returns 'exact' | 'wrong'. */
export function checkEasy(answer, jyutpingForms) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  const a = norm(answer);
  if (!a) return 'wrong';
  for (const f of jyutpingForms.filter(Boolean)) {
    if (norm(spellPhrase(f)) === a) return 'exact';
    if (norm(f.replace(/[1-6]/g, '')) === a) return 'exact'; // toneless Jyutping also counts
  }
  return 'wrong';
}

/**
 * Which syllable was wrong in a typed answer, in Noah's spelling. Same shape as tones.diffTyped:
 * { form, rows: [{ expected, typed, status: 'ok' | 'sound' | 'missing' }], extra: [typed words not in the answer] }.
 * Words typed without spaces ("layho") are split where they spell consecutive syllables.
 */
export function diffEasy(answer, jyutpingForms) {
  const words = String(answer || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  let best = null;
  for (const form of jyutpingForms.filter(Boolean)) {
    const exp = spellPhrase(form).split(' ').filter(Boolean);
    if (!exp.length) continue;
    const typed = [];
    for (const w of words) {
      let done = false;
      for (let a = 0; a < exp.length && !done; a++) {
        let joined = '';
        for (let b = a; b < exp.length; b++) {
          joined += exp[b];
          if (joined.length > w.length) break;
          if (b > a && joined === w) {
            typed.push(...exp.slice(a, b + 1));
            done = true;
            break;
          }
        }
      }
      if (!done) typed.push(w);
    }
    const n = typed.length;
    const m = exp.length;
    const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    const sub = (i, j) => (typed[i] === exp[j] ? 0 : 1);
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + sub(i - 1, j - 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
    const rows = [];
    const extra = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + sub(i - 1, j - 1)) {
        rows.unshift({ expected: exp[j - 1], typed: typed[i - 1], status: typed[i - 1] === exp[j - 1] ? 'ok' : 'sound' });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || D[i][j] === D[i][j - 1] + 1)) {
        rows.unshift({ expected: exp[j - 1], typed: null, status: 'missing' });
        j--;
      } else {
        extra.unshift(typed[i - 1]);
        i--;
      }
    }
    if (!best || D[n][m] < best.cost) best = { cost: D[n][m], form, rows, extra };
  }
  return best ? { form: best.form, rows: best.rows, extra: best.extra } : { form: null, rows: [], extra: words };
}
