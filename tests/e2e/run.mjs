// End-to-end test in real Chrome with a fake microphone and an in-memory stand-in for Supabase.
// Run: node tests/e2e/run.mjs   (needs Playwright and Chrome; see TESTING.md)
//
// What this proves: the app's screens, flows, local saving and sync calls work together.
// What it does NOT prove: that the real Supabase project, its security rules, real phones
// or real voices behave the same. Those need the manual checks in TESTING.md.

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require('/opt/node-tools/node_modules/playwright');
}

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const OUT = join(ROOT, 'tests/e2e/screens');
const SB = 'https://test-project.supabase.co';
const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`);
};

// ---------------------------------------------------------------- static server
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(ROOT, path === '/' ? 'index.html' : path);
  if (path === '/config.js') {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    return res.end(`window.APP_CONFIG = { supabaseUrl: '${SB}', supabaseKey: 'test-key' };`);
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(5173, r));

// ---------------------------------------------------------------- fake Supabase
const USERS = {
  'noah@example.com': { id: '11111111-1111-4111-8111-111111111111', role: 'learner', name: 'Noah' },
  'her@example.com': { id: '22222222-2222-4222-8222-222222222222', role: 'native', name: 'Mei' },
};
const db = { item_native: [], learner_items: [], learner_notes: [], progress: [], review_log: [], phrase_of_day: [], word_orders: [], learnt_items: [], heard_checks: [], storage: new Map() };
const KEYS = { item_native: ['item_id'], learner_items: ['id'], learner_notes: ['user_id', 'item_id'], progress: ['user_id', 'item_id', 'skill'], review_log: ['id'], phrase_of_day: ['learner_id', 'day'], word_orders: ['id'], learnt_items: ['learner_id', 'item_id'], heard_checks: ['id'] };
// Until schema.sql 0.4.0 is run, the real database refuses the 'vocab' skill. Start that way.
let schema040 = false;
const tokens = new Map();

function userFromAuth(headers) {
  const t = (headers.authorization || '').replace('Bearer ', '');
  return tokens.get(t) || null;
}

async function fakeSupabase(route) {
  const req = route.request();
  const url = new URL(req.url());
  const method = req.method();
  const headers = req.headers();
  const json = (status, body, extra = {}) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*', ...extra } });
  if (method === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });

  // Auth
  if (url.pathname === '/auth/v1/token') {
    const body = JSON.parse(req.postData() || '{}');
    const u = USERS[body.email];
    if (!u || body.password !== 'pass1234') return json(400, { error: 'invalid_grant', error_description: 'Invalid login credentials', code: 'invalid_credentials', msg: 'Invalid login credentials' });
    const token = `tok-${u.id}`;
    tokens.set(token, { ...u, email: body.email });
    const user = { id: u.id, aud: 'authenticated', role: 'authenticated', email: body.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
    return json(200, { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user });
  }
  if (url.pathname.startsWith('/auth/v1/logout')) return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
  if (url.pathname === '/auth/v1/user') {
    const u = userFromAuth(headers);
    return u ? json(200, { id: u.id, email: u.email, aud: 'authenticated' }) : json(401, { msg: 'no' });
  }

  const me = userFromAuth(headers);
  // Storage
  if (url.pathname.startsWith('/storage/v1/object/')) {
    const path = url.pathname.replace('/storage/v1/object/', '').replace(/^(authenticated|public)\//, '').replace(/^recordings\//, '');
    if (method === 'POST' || method === 'PUT') {
      if (!me || me.role !== 'native') return json(403, { message: 'new row violates row-level security policy' });
      db.storage.set(decodeURIComponent(path), { body: req.postDataBuffer(), type: headers['content-type'] });
      return json(200, { Key: `recordings/${path}`, Id: 'x' });
    }
    const obj = db.storage.get(decodeURIComponent(path));
    if (!obj) return json(404, { message: 'Object not found' });
    return route.fulfill({ status: 200, body: obj.body, contentType: obj.type, headers: { 'access-control-allow-origin': '*' } });
  }

  // REST
  const m = url.pathname.match(/^\/rest\/v1\/(\w+)$/);
  if (!m) return json(404, { message: `unhandled ${url.pathname}` });
  const table = m[1];
  if (!me) return json(401, { message: 'JWT required' });
  const single = (headers.accept || '').includes('vnd.pgrst.object');
  const wantRows = (headers.prefer || '').includes('return=representation');
  if (table === 'members') {
    return json(200, Object.entries(USERS).map(([, u]) => ({ user_id: u.id, role: u.role, display_name: u.name })));
  }
  const rows = db[table];
  const ownOnly = ['learner_notes', 'progress', 'review_log'].includes(table);
  if (method === 'GET') {
    let out = ownOnly ? rows.filter((r) => r.user_id === me.id) : rows;
    const range = headers.range || url.searchParams.get('offset');
    if (headers.range) {
      const [a, b] = headers.range.split('-').map(Number);
      out = out.slice(a, b + 1);
    }
    return json(200, out);
  }
  if (method === 'POST') {
    if (table === 'item_native' && me.role !== 'native') return json(403, { message: 'row-level security' });
    const body = JSON.parse(req.postData());
    const list = Array.isArray(body) ? body : [body];
    const ignore = (headers.prefer || '').includes('ignore-duplicates');
    if (table === 'progress' && !schema040 && list.some((r) => !['listening', 'speaking', 'reading', 'typing', 'writing'].includes(r.skill))) {
      return json(400, { code: '23514', message: 'new row for relation "progress" violates check constraint "progress_skill_check"' });
    }
    if (table === 'word_orders' && me.role !== 'native' && list.some((r) => r.status !== 'pending')) return json(403, { message: 'row-level security' });
    const saved = [];
    for (const r0 of list) {
      const r = { ...r0 };
      if (ownOnly && !r.user_id) r.user_id = me.id;
      if (table === 'learner_items' && !r.owner) r.owner = me.id;
      if (table === 'learnt_items') {
        if (me.role !== 'learner' || (r.learner_id && r.learner_id !== me.id)) return json(403, { message: 'row-level security' });
        r.learner_id = me.id;
      }
      if (table === 'heard_checks') {
        if (me.role !== 'native' || (r.created_by && r.created_by !== me.id)) return json(403, { message: 'row-level security' });
        r.created_by = me.id;
      }
      if (table === 'phrase_of_day') {
        if (me.role !== 'learner' || (r.learner_id && r.learner_id !== me.id)) return json(403, { message: 'row-level security' });
        r.learner_id = me.id;
      }
      if (table === 'learner_items') r.created_at = r.created_at || new Date().toISOString();
      const k = KEYS[table];
      const i = rows.findIndex((x) => k.every((c) => x[c] === r[c]));
      if (i >= 0) {
        if (ignore) continue;
        // Mirror the server trigger: best_stage never drops.
        if (table === 'progress') r.best_stage = Math.max(rows[i].best_stage, r.best_stage);
        rows[i] = { ...rows[i], ...r };
        saved.push(rows[i]);
      } else {
        rows.push(r);
        saved.push(r);
      }
    }
    if (!wantRows) return route.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' } });
    return json(201, single ? saved[0] : saved);
  }
  if (method === 'PATCH') {
    const id = (url.searchParams.get('id') || '').replace('eq.', '');
    const body = JSON.parse(req.postData());
    const i = rows.findIndex((x) => x.id === id);
    if (i < 0) return json(404, { message: 'none' });
    rows[i] = { ...rows[i], ...body };
    return json(200, single ? rows[i] : [rows[i]]);
  }
  return json(405, { message: 'method' });
}

// ---------------------------------------------------------------- browser
await mkdir(OUT, { recursive: true });
const browser = await playwright.chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${join(ROOT, 'tests/e2e/fake-voice.wav')}`, '--autoplay-policy=no-user-gesture-required'],
});

async function newPhone() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['microphone'], isMobile: true, hasTouch: true });
  await ctx.route(`${SB}/**`, fakeSupabase);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  return { ctx, page };
}

async function signIn(page, email) {
  await page.goto('http://localhost:5173/');
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', 'pass1234');
  await page.click('button[type=submit]');
}

// Tap to record, then tap to stop after ms, unless it has already stopped by itself (0.6.0).
async function record(page, ms = 1600, scope = page) {
  const btn = scope.locator('.rec-btn').first();
  await btn.click();
  await page.waitForTimeout(ms);
  if (await btn.evaluate((b) => b.classList.contains('recording'))) await btn.click();
}

const shot = (page, name) => page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true });

try {
  // ---- Bad password
  {
    const { ctx, page } = await newPhone();
    await page.goto('http://localhost:5173/');
    await shot(page, '00-login');
    await page.fill('input[name=email]', 'noah@example.com');
    await page.fill('input[name=password]', 'wrong');
    await page.click('button[type=submit]');
    await page.waitForSelector('.error:not(:empty)');
    check('wrong password shows a clear message', (await page.textContent('.error')).includes('did not match'));
    await ctx.close();
  }

  // ---- Her side
  {
    const { ctx, page } = await newPhone();
    await signIn(page, 'her@example.com');
    await page.waitForSelector('text=Recordings');
    await shot(page, '10-native-home');
    check('her side opens on the recording list', (await page.locator('.rec-row').count()) >= 43, `${await page.locator('.rec-row').count()} rows`);
    await page.click('text=Start recording');
    await page.waitForSelector('.record-card');
    // 0.6.0: recording stops by itself after speech then silence. The fake microphone loops
    // 0.9 s of voice with 0.6 s gaps, so use a shorter quiet setting than the app's own.
    const autoStop = await page.evaluate(async () => {
      const audio = await import('./src/audio.js');
      audio.audioContext();
      const t0 = performance.now();
      return await new Promise(async (resolve) => {
        let rec = null;
        const fail = setTimeout(() => resolve({ ok: false, ms: performance.now() - t0 }), 6000);
        rec = await audio.startRecording({ maxSeconds: 8, autoStop: { silenceMs: 400, minSpeechMs: 200 }, onAutoStop: async () => {
          clearTimeout(fail);
          const ms = performance.now() - t0;
          const { blob } = await rec.stop();
          resolve({ ok: true, ms, size: blob.size });
        } });
      });
    });
    check('recording stops by itself when the speaker stops', autoStop.ok && autoStop.ms < 4000 && autoStop.size > 500, JSON.stringify(autoStop));
    await record(page);
    await page.waitForSelector('text=New take ready');
    const recBlocks = page.locator('.rec-block');
    await record(page, 1600, recBlocks.nth(1));
    await page.click("text=Yes, that's how I'd say it");
    await shot(page, '11-native-record');
    await page.click('text=Save and next');
    await page.waitForFunction(() => location.hash.includes('t01-002'));
    const row = db.item_native.find((r) => r.item_id === 't01-001');
    check('her recording and approval saved', !!(row && row.approved && row.audio_natural && row.audio_careful && db.storage.has(row.audio_natural)), row && row.audio_natural);
    check('her pitch line saved with the recording', !!(row && row.pitch_natural && row.pitch_natural.hz.length > 20), row && row.pitch_natural && `${row.pitch_natural.hz.length} points, median ${row.pitch_natural.median} Hz`);

    // Correct the second item's wording.
    await record(page);
    await page.waitForSelector('text=New take ready');
    await page.click('text=I would say it differently');
    await page.fill('input[name=jyutping_override]', 'lei5 hou2');
    await page.fill('textarea[name=note]', 'Most people say lei5.');
    await page.click('text=Save and next');
    await page.waitForFunction(() => location.hash.includes('t01-003'));
    const row2 = db.item_native.find((r) => r.item_id === 't01-002');
    check('her correction saved as an override', row2 && row2.jyutping_override === 'lei5 hou2' && row2.approved);
    // Two more, quickly, for listening distractors.
    for (const id of ['t01-003', 't01-004']) {
      await record(page);
      await page.waitForSelector('text=New take ready');
      await page.click("text=Yes, that's how I'd say it");
      await page.click('text=Save and next');
      await page.waitForFunction((x) => !location.hash.includes(x), id);
    }
    await page.goto('http://localhost:5173/#/');
    await page.waitForTimeout(1500);
    await shot(page, '12-native-after');
    console.log('   native rows:', JSON.stringify(db.item_native.map((r) => [r.item_id, r.approved, !!r.audio_natural])));
    check('done items show as done on her list', (await page.locator('.dot-done').count()) === 4);
    check('no errors on her side', page.errors.length === 0, page.errors.join(' | '));
    await ctx.close();
  }

  // ---- Learner
  {
    const { ctx, page } = await newPhone();
    await signIn(page, 'noah@example.com');
    await page.waitForSelector('.tierbar');
    await shot(page, '20-today');
    check('Today shows five skill bars', (await page.locator('.tierbar').count()) === 5);
    check('listening is open because she has recorded', !(await page.locator('.chip', { hasText: 'Listening' }).isDisabled()));

    // His notebook words are merged automatically on first sign-in.
    await page.waitForFunction(() => document.body.textContent.includes('of your words'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const starter = db.learner_items.length;
    check('notebook words merged on first sign-in', starter > 290, `${starter} words`);
    await page.reload();
    await page.waitForSelector('.tierbar');
    await page.waitForTimeout(2000);
    check('merge does not run twice', db.learner_items.length === starter, `${db.learner_items.length}`);

    // Import words.
    await page.click('.tab >> text=Words');
    await page.waitForTimeout(800);
    await shot(page, '21a-words-empty');
    console.log('   errors so far:', page.errors.join(' | '));
    await page.click('text=Add or import words');
    await page.fill('textarea', 'English,Sound-alike,Characters,Jyutping\napple,ah pull,蘋果,ping4 gwo2\nI / me,or,我,ngo5\ngood morning,joe sun,早晨,zou2 san4\n"tea, hot",chaa,熱茶,jit6 caa4');
    await page.waitForSelector('text=Ready to import 4 words');
    await shot(page, '21-import');
    await page.click('button:has-text("Import 4 words")');
    await page.waitForTimeout(1500);
    await shot(page, '21b-after-import');
    console.log('   errors after import:', page.errors.join(' | '), db.learner_items.length);
    await page.waitForSelector('.item-row');
    check('imported 3 new words, linked 1 to the syllabus', db.learner_items.length - starter === 3, `${db.learner_items.length - starter} new rows`);
    check('sound-alike for the matched phrase kept on the syllabus item', await page.evaluate(() => JSON.stringify(localStorage).includes('joe sun')));
    await shot(page, '22-words');

    // Check imported sound-alikes one by one.
    await page.click('button:has-text("Start checking")');
    await page.waitForSelector('.soundalike-big');
    await shot(page, '23-check');
    const first = await page.textContent('.prompt');
    await page.click('button:has-text("Yes, that")');
    await page.waitForFunction((f) => document.querySelector('.prompt') && document.querySelector('.prompt').textContent !== f, first);
    await page.click('button:has-text("No, let me write it")');
    await page.fill('form input', 'my own spelling');
    await page.click('button:has-text("Save")');
    await page.waitForTimeout(500);
    for (let n = 0; n < 400 && !(await page.locator('text=All checked.').count()); n++) {
      await page.click('button:has-text("Yes, that")');
      await page.waitForTimeout(40);
    }
    await page.waitForSelector('text=All checked.');
    await page.waitForTimeout(2000);
    const notChecked = db.learner_items.filter((r) => r.source !== 'import-checked');
    check('check screen: every imported word confirmed', notChecked.length === 0, `${notChecked.length} unchecked`);
    check('check screen: typed spelling saved as the sound-alike', db.learner_notes.some((n) => n.soundalike === 'my own spelling'));

    // Daily 15.
    await page.click('.tab >> text=Today');
    await page.click('button:has-text("Start")');
    await page.waitForSelector('.exercise');
    const seen = new Set();
    let steps = 0;
    let summary = false;
    let toneVerdicts = [];
    const sylChips = [];
    let sylPanelOk = false;
    let knownNo = false;
    let knownYes = 0;
    while (steps < 40) {
      if (await page.locator('.summary').count()) { summary = true; break; }
      await page.waitForSelector('.exercise', { timeout: 10000 });
      const eyebrow = (await page.locator('.exercise .eyebrow').first().textContent()).trim();
      seen.add(eyebrow);
      if (steps < 12) await shot(page, `3${String(steps).padStart(1, '0')}-${eyebrow.toLowerCase().replace(/\W+/g, '-')}`);
      if (eyebrow === 'Say it' && page.errors.length) console.log('   page errors:', page.errors.join(' | '));
      if (await page.locator('.exercise >> text=Still know it?').count()) {
        // Notebook words: a quick check. Say no once (it goes into practice), yes otherwise.
        if (!knownNo) {
          knownNo = true;
          await page.click('text=Show me');
          await page.click('text=No, practise it');
        } else {
          knownYes++;
          await page.click('.exercise >> button:has-text("Yes")');
        }
      } else if (/New phrase|One of your words/.test(eyebrow)) {
        await page.fill('.exercise input', 'test sound-alike');
        await page.click('text=Got it');
      } else if (eyebrow === 'Listen') {
        await page.locator('.option').first().click();
        await page.click('text=Continue');
      } else if (eyebrow === 'Say it') {
        await record(page, 1900);
        await page.waitForSelector('text=Were the sounds right?', { timeout: 15000 });
        toneVerdicts.push((await page.textContent('.verdict')).trim());
        sylChips.push(await page.locator('.syl-chip').count());
        if (!sylPanelOk && (await page.locator('.syl-chip').count())) {
          await page.locator('.syl-chip').first().click();
          await page.waitForSelector('.syl-panel:not([hidden]) .syl-note');
          sylPanelOk = (await page.locator('.syl-panel .rec-btn').count()) === 1;
          const yours = page.locator('.syl-panel button:has-text("Yours")');
          if (await yours.count()) await yours.click();
          await shot(page, '45-syllable-feedback');
        }
        await shot(page, `4${steps % 10}-speaking-result`);
        await page.click('.exercise >> text=Yes');
      } else if (eyebrow === 'Type it') {
        await page.fill('.input-jp', 'zou2 san4');
        await page.click('text=Check');
        await page.click('text=Continue');
      } else if (eyebrow.startsWith('Read it')) {
        await page.click('.exercise >> button:has-text("Check")');
        await page.click('text=I read it');
      } else if (eyebrow.startsWith('Write it')) {
        await page.click('[aria-label="End session"]');
      } else {
        await page.click('text=Continue').catch(() => {});
      }
      steps++;
    }
    if (!summary) {
      await page.click('[aria-label="End session"]');
      await page.waitForSelector('.summary');
    }
    await shot(page, '50-summary');
    console.log('   exercise types seen:', [...seen].join(', '));
    console.log('   tone verdicts:', toneVerdicts.slice(0, 4).join(' / '));
    check('notebook words come up as "Still know it?" checks', knownNo && knownYes > 0, `${knownYes} yes`);
    check('reading, typing and writing are not in Daily 15', !seen.has('Read it') && !seen.has('Type it') && !seen.has('Write it'), [...seen].join(', '));
    check('session included intros, listening and speaking', seen.has('New phrase') && seen.has('Listen') && seen.has('Say it'));
    check('tone feedback produced a verdict (not "couldn\'t hear")', toneVerdicts.some((v) => !/couldn't hear/.test(v)));
    check('speaking result shows a chip per syllable', sylChips.some((n) => n > 0), sylChips.join(','));
    check('tapping a syllable opens its note, playback and a one-syllable retry', sylPanelOk);
    const summaryText = await page.textContent('.summary');
    check('summary has a plain-English can-do line', /You can now/.test(summaryText));
    check('summary has no "x of y" counters', !/\d+\s+of\s+\d+/.test(summaryText));
    await page.waitForTimeout(2500);
    const myProgress = db.progress.filter((r) => r.user_id === USERS['noah@example.com'].id && !r.item_id.startsWith('_bar'));
    check('progress synced to the server', myProgress.length > 0, `${myProgress.length} rows`);
    check('answer history synced', db.review_log.length > 0, `${db.review_log.length} entries`);
    check('sound-alikes synced', db.learner_notes.some((n) => n.soundalike === 'test sound-alike'));

    // Bars after the session; then a reload keeps everything.
    await page.click('button:has-text("Done")');
    await page.waitForSelector('.tierbar');
    // Measure what was actually learnt (sum of best stages), not a rounded bar that can read 0 both times.
    const learnt = () => page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(':progress'));
      const p = k ? JSON.parse(localStorage.getItem(k)) : {};
      return Object.values(p).reduce((sum, e) => sum + (e.best || 0), 0);
    });
    const pctBefore = await page.locator('.tierbar .bar').nth(1).getAttribute('aria-valuenow');
    const learntBefore = await learnt();
    await shot(page, '51-today-after');
    await page.reload();
    await page.waitForSelector('.tierbar');
    const pctAfter = await page.locator('.tierbar .bar').nth(1).getAttribute('aria-valuenow');
    const learntAfter = await learnt();
    check('progress survives a reload', learntBefore > 0 && learntAfter === learntBefore && pctAfter === pctBefore, `learnt ${learntBefore} → ${learntAfter}, speaking bar ${pctBefore} → ${pctAfter}`);

    // Wipe the phone's local data: the server copy restores it.
    await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('cz:v1:') ).forEach((k) => localStorage.removeItem(k)));
    await page.reload();
    await page.waitForSelector('.tierbar');
    await page.waitForTimeout(1500);
    const pctRestored = await page.locator('.tierbar .bar').nth(1).getAttribute('aria-valuenow');
    const speakingBefore = myProgress.length;
    check('progress restored from the server after local data is wiped', Number(pctRestored) >= 0 && (await page.evaluate(() => Object.keys(localStorage).some((k) => k.endsWith(':progress')))), `speaking bar ${pctRestored}, ${speakingBefore} server rows`);

    // Offline answers are kept and sent later.
    const logBefore = db.review_log.length;
    await ctx.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await page.evaluate(() => (location.hash = '#/practice?mode=skill&skill=speaking'));
    await page.waitForSelector('.exercise', { timeout: 10000 }).catch(() => {});
    let offlineAnswered = false;
    for (let i = 0; i < 3 && (await page.locator('.exercise .eyebrow', { hasText: /New phrase|One of your words/ }).count()); i++) {
      await page.click('text=Got it');
      await page.waitForTimeout(300);
    }
    if (await page.locator('.exercise >> text=Still know it?').count()) {
      await page.click('.exercise >> button:has-text("Yes")');
      offlineAnswered = true;
    } else if (await page.locator('.exercise .eyebrow', { hasText: 'Say it' }).count()) {
      await page.click('text=Show me first');
      await record(page, 1900);
      await page.waitForSelector('text=Were the sounds right?', { timeout: 15000 }).catch(() => {});
      if (await page.locator('.exercise >> text=Yes').count()) {
        await page.click('.exercise >> text=Yes');
        offlineAnswered = true;
      }
    }
    const pending = await page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(':outbox'));
      return k ? JSON.parse(localStorage.getItem(k)).log.length : 0;
    });
    check('an answer given offline waits in the outbox', offlineAnswered && pending > 0, `answered ${offlineAnswered}, pending ${pending}`);
    await ctx.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForTimeout(3000);
    check('outbox is sent when back online', db.review_log.length > logBefore, `${logBefore} → ${db.review_log.length}`);

    // Writing (0.8.0): one word at a time, stroke order checked.
    let readShot = false;
    let readCharsOnly = false;
    let readChoice = false;
    let outlineToggles = false;
    await page.evaluate(() => (location.hash = '#/practice?mode=skill&skill=reading'));
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.exercise, .summary', { timeout: 10000 }).catch(() => {});
      if (await page.locator('.summary').count()) break;
      const eb = ((await page.locator('.exercise .eyebrow').first().textContent().catch(() => '')) || '').trim();
      if (eb.startsWith('Read it')) {
        if (!readShot) {
          readCharsOnly = /Word/.test(eb) && !(await page.locator('.exercise .jp').count()) && !(await page.locator('.exercise .english').count());
          await shot(page, '62-reading-word');
        }
        if (await page.locator('.exercise .option').count()) {
          readChoice = true;
          await page.locator('.exercise .option').first().click();
          if (!readShot) { await shot(page, '63-reading-choice'); readShot = true; }
          await page.click('.exercise >> text=Continue');
        } else {
          await page.click('.exercise >> button:has-text("Check")');
          if (!readShot) { await shot(page, '63-reading-checked'); readShot = true; }
          await page.click('.exercise >> text=I read it');
        }
      } else if (await page.locator('.exercise >> text=Got it').count()) await page.click('.exercise >> text=Got it');
      else if (await page.locator('.exercise >> button:has-text("Yes")').count()) await page.click('.exercise >> button:has-text("Yes")');
      else break;
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => (location.hash = '#/practice?mode=skill&skill=writing'));
    await page.waitForSelector('.write-target svg', { timeout: 15000 }).catch(() => {});
    const drawStroke = async (median) => {
      const box = await page.locator('.write-target svg').first().boundingBox();
      const pad = 14;
      const scale = (box.width - 2 * pad) / 1024;
      const xOff = pad;
      const yOff = 124 * scale + pad;
      const pts = median.map(([x, y]) => [box.x + x * scale + xOff, box.y + box.height - yOff - y * scale]);
      // The drawing layer sits over the guide.
      await page.mouse.move(...pts[0]);
      await page.mouse.down();
      for (const p of pts.slice(1)) await page.mouse.move(...p, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(120);
    };
    let orderFlagged = false;
    let wroteWord = false;
    let slots = 0;
    let quietWhileWriting = true;
    if (await page.locator('.write-target svg').count()) {
      slots = await page.locator('.write-slot').count();
      for (let c = 0; c < slots; c++) {
        await page.waitForFunction((k) => document.querySelectorAll('.write-slot')[k]?.classList.contains('current') && document.querySelector('.write-target svg'), c, { timeout: 5000 });
        await page.waitForTimeout(200);
        const ch = await page.getAttribute('.write-target', 'data-char');
        const data = await page.evaluate(async (x) => (await fetch(`vendor/hanzi/${encodeURIComponent(x)}.json`)).json(), ch);
        if (c === 0 && (await page.locator('.exercise >> button:has-text("Hide outline")').count())) {
          await page.click('.exercise >> button:has-text("Hide outline")');
          outlineToggles = (await page.locator('.exercise >> button:has-text("Show outline")').count()) === 1 && /From memory/.test(await page.textContent('.mode-tag'));
          await page.click('.exercise >> button:has-text("Show outline")');
        }
        const order = data.medians.map((_, k) => k);
        if (c === 0 && order.length > 1) order.unshift(order.pop()); // last stroke first: wrong order
        for (const k of order) await drawStroke(data.medians[k]);
        if (c === 0) {
          quietWhileWriting = /marked when you finish|in the order you think/.test((await page.textContent('.write-status')) || '') && !(await page.locator('.write-review').count());
          await shot(page, '60-writing-free');
        }
        await page.click(c === slots - 1 ? '.exercise >> button:has-text("Done")' : '.exercise >> button:has-text("Next character")');
      }
      await page.waitForSelector('.write-review', { timeout: 8000 }).catch(() => {});
      wroteWord = (await page.locator('.write-review').count()) === 1;
      orderFlagged = (await page.locator('.write-mine polyline.slip').count()) === 1;
      await shot(page, '61-writing-marked');
      if (await page.locator('.exercise >> text=Watch it written').count()) {
        await page.locator('.exercise >> text=Watch it written').first().click();
        await page.waitForTimeout(1500);
      }
    }
    check('writing shows one word at a time, a box per character', slots >= 1 && slots <= 4, `${slots} characters`);
    check('nothing interrupts while writing; order is marked afterwards', quietWhileWriting);
    check('the stroke written out of order is shown in red afterwards', orderFlagged);
    const doneText = wroteWord ? await page.textContent('.result') : '';
    check('a word with an order slip ends as "Nearly", says so and shows the right order', wroteWord && /Nearly/.test(doneText) && /out of order/.test(doneText) && /Right order/.test(doneText), doneText.slice(0, 80));
    check('reading shows only the characters of one word until checked', readCharsOnly);
    check('reading can be multiple choice', readChoice);
    check('the writing outline can be hidden and shown again', outlineToggles);
    if (wroteWord) await page.click('.exercise >> text=Continue');

    // Topics page.
    await page.goto('http://localhost:5173/#/topics');
    await page.waitForSelector('.topic-card');
    await shot(page, '60-topics');
    const visibleTopics = await page.locator('.topic-card').allTextContents();
    check('only the first topic (and your words, and the app-words topic once met) are visible', visibleTopics.filter((t) => !t.includes('Words around the app')).length === 2, visibleTopics.map((t) => t.slice(0, 20)).join(' / '));
    await page.click('.topic-card >> nth=0');
    await page.waitForSelector('text=What this topic gives you');
    await shot(page, '61-topic');

    // You page: sound switch remembers its setting; backup download works.
    await page.goto('http://localhost:5173/#/you');
    await page.waitForSelector('button.toggle:has-text("Sounds")');
    await shot(page, '70-you');
    const soundBtn = page.locator('button.toggle:has-text("Sounds")');
    const was = await soundBtn.getAttribute('aria-pressed');
    await soundBtn.click();
    const stored = await page.evaluate(() => localStorage.getItem('cz-sound'));
    check('sound switch turns sounds off and remembers it', was === 'true' && (await soundBtn.getAttribute('aria-pressed')) === 'false' && stored === 'off');
    await soundBtn.click();
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click('text=Download a backup')]);
    check('backup download starts', /cantonese-progress-/.test(download.suggestedFilename()), download.suggestedFilename());
    check('no errors on the learner side', page.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|fetch/.test(e)).length === 0, page.errors.join(' | '));

    // ---- 0.3.0 features ----------------------------------------------------------
    // Phrase of the day: he says it, she understood.
    await page.goto('http://localhost:5173/#/');
    await page.waitForSelector('.pod');
    await shot(page, '80-phrase-of-day');
    check('phrase of the day appears on Today', (await page.locator('.pod button:has-text("I said it")').count()) === 1);
    await page.click('.pod button:has-text("I said it")');
    await page.click('.pod button:has-text("Yes")');
    await page.waitForSelector('.pod-done');
    await page.waitForTimeout(2500);
    const podRow = db.phrase_of_day[0];
    check('phrase of the day is shared with the server', !!(podRow && podRow.understood === true && podRow.said_at), JSON.stringify(podRow));

    // Focus picker: Struggling across everything.
    await page.click('.seg:has-text("Struggling")');
    await page.click('.chip-all');
    await page.waitForSelector('.session');
    await page.waitForTimeout(500);
    check('focus picker starts a Struggling session', (await page.textContent('.session-title')).includes('Struggling'), await page.textContent('.session-title'));
    await shot(page, '81-struggling');
    if (!(await page.locator('.summary').count())) await page.click('[aria-label="End session"]');
    await page.waitForSelector('.summary');

    // Listening formats: make her four phrases mature, then practise listening.
    const uid = USERS['noah@example.com'].id;
    await page.waitForTimeout(3000); // let any sync finish, so it can't overwrite the change
    // ...and wait until nothing is left to send (more practice earlier in the run means more to sync).
    await page.waitForFunction((u) => {
      const o = JSON.parse(localStorage.getItem(`cz:v1:${u}:outbox`) || '{}');
      return !Object.keys(o.progress || {}).filter((k) => !k.endsWith('|vocab')).length && !(o.log || []).length;
    }, uid, { timeout: 20000 }).catch(() => {});
    await page.evaluate(({ uid }) => {
      const key = `cz:v1:${uid}:progress`;
      const p = JSON.parse(localStorage.getItem(key));
      const now = Date.now();
      const stages = { 't01-001': 6, 't01-002': 3, 't01-003': 3, 't01-004': 6 };
      for (const [id, stage] of Object.entries(stages)) {
        p[`${id}|listening`] = { state: { stage, due: now - 1000, reps: 5, lapses: 0, last: now - 86400000, introduced: true }, best: stage, updatedAt: now };
      }
      localStorage.setItem(key, JSON.stringify(p));
    }, { uid });
    await page.goto('http://localhost:5173/#/');
    await page.reload();
    await page.waitForSelector('.tierbar');
    await page.evaluate(() => (location.hash = '#/practice?mode=skill&skill=listening&focus=recap'));
    await page.waitForSelector('.exercise');
    const formats = new Set();
    let diffShown = false;
    for (let n = 0; n < 40 && !(await page.locator('.summary').count()); n++) {
      await page.waitForSelector('.exercise .prompt', { timeout: 8000 });
      const prompt = (await page.textContent('.exercise .prompt')).trim();
      if (prompt === 'Put her words in order') {
        if (!formats.has('tiles')) await shot(page, '82-listen-tiles');
        formats.add('tiles');
        const tiles = page.locator('.tile-bank .tile');
        const need = await page.evaluate(() => document.querySelectorAll('.tile-bank .tile').length);
        for (let k = 0; k < need && (await page.locator('.actions button:has-text("Check")').isDisabled()); k++) await tiles.nth(k).click();
        await page.click('.actions button:has-text("Check")');
        await page.click('text=Continue');
      } else if (await page.locator('.exercise .input-jp').count()) {
        formats.add('type');
        await page.fill('.input-jp', 'nei5 hou3');
        await page.click('button:has-text("Check")');
        if (await page.locator('.typed-diff').count()) {
          diffShown = true;
          if (!formats.has('diffshot')) await shot(page, '83-listen-type-diff');
          formats.add('diffshot');
        }
        await page.click('text=Continue');
      } else {
        formats.add('choice');
        await page.locator('.option').first().click();
        await page.click('text=Continue');
      }
    }
    if (!(await page.locator('.summary').count())) await page.click('[aria-label="End session"]');
    check('listening uses word tiles and typing for mature phrases', formats.has('tiles') && formats.has('type'), [...formats].join(', '));
    check('a wrong typed answer shows exactly which syllable or tone was off', diffShown);

    // Gradually-Cantonese labels: learn the word for "listening" (聽).
    await page.waitForTimeout(3000); // let any sync finish, so it can't overwrite the change
    await page.evaluate(({ uid }) => {
      const key = `cz:v1:${uid}:progress`;
      const p = JSON.parse(localStorage.getItem(key));
      const now = Date.now();
      p['ui-001|speaking'] = { state: { stage: 2, due: now + 86400000, reps: 3, lapses: 0, last: now, introduced: true }, best: 2, updatedAt: now };
      localStorage.setItem(key, JSON.stringify(p));
    }, { uid });
    await page.goto('http://localhost:5173/#/');
    await page.reload();
    await page.waitForSelector('.tierbar');
    const chipText = await page.locator('.chip').nth(1).innerText();
    check('a learnt label switches to his spelling (no tone numbers)', chipText.includes('teng') && !chipText.includes('teng1'), chipText);
    await page.waitForTimeout(3000); // let any sync finish, so it can't overwrite the change
    await page.evaluate(({ uid }) => {
      const key = `cz:v1:${uid}:progress`;
      const p = JSON.parse(localStorage.getItem(key));
      const now = Date.now();
      p['ui-001|reading'] = { state: { stage: 2, due: now + 86400000, reps: 3, lapses: 0, last: now, introduced: true }, best: 2, updatedAt: now };
      localStorage.setItem(key, JSON.stringify(p));
    }, { uid });
    await page.reload();
    await page.waitForSelector('.tierbar');
    const chipZh = await page.locator('.chip').nth(1).innerText();
    check('once it can be read, the label switches to characters', chipZh.includes('聽'), chipZh);
    await page.locator('.chip').nth(1).locator('[data-en]').dispatchEvent('contextmenu');
    await page.waitForSelector('.label-bubble');
    check('press and hold shows the English', (await page.textContent('.label-bubble')) === 'Listening');
    await shot(page, '84-cantonese-label');
    check('no errors in the new features', page.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|fetch/.test(e)).length === 0, page.errors.join(' | '));

    // ---- 0.4.0 Vocab section ------------------------------------------------------
    const syl = JSON.parse(await readFile(join(ROOT, 'content/syllabus.json'), 'utf8'));
    const byEnglish = new Map();
    for (const it of syl.items) {
      // Several sentences can share an English prompt: keep them all and pick by the tiles shown.
      const put = (en, v) => byEnglish.set(en, [...(byEnglish.get(en) || []), v]);
      if (it.tiles && it.tiles.length >= 2) put(it.english, { key: it.id, orders: it.orders });
      (it.examples || []).forEach((e, n) => put(e.english, { key: `${it.id}#${n}`, orders: e.orders }));
    }
    check('Vocab has its own tab', (await page.locator('.tab[href="#/vocab"]').count()) === 1);
    await page.goto('http://localhost:5173/#/vocab');
    await page.waitForSelector('.pattern-list');
    check('Vocab page lists the nine sentence patterns', (await page.locator('.pattern-list li').count()) === 9);
    await shot(page, '90-vocab');
    await page.click('.hero button:has-text("Start")');
    await page.waitForSelector('.session');
    const kinds = new Set();
    let builtNew = false;
    let builtRight = false;
    let decoyMarked = false;
    let tapped = false;
    for (let n = 0; n < 30 && !(await page.locator('.summary').count()); n++) {
      await page.waitForSelector('.exercise .eyebrow', { timeout: 8000 });
      const eyebrow = (await page.textContent('.exercise .eyebrow')).trim();
      if (await page.locator('.tile-bank').count()) {
        kinds.add(eyebrow.startsWith('Pattern') ? 'pattern' : 'build');
        const english = (await page.textContent('.exercise .prompt')).trim();
        const bankWords = await page.locator('.tile-bank .tile-hanzi').allTextContents();
        const fits = (o) => o.every((w) => bankWords.includes(w));
        const target = (byEnglish.get(english) || []).find((t) => t.orders.length && fits(t.orders[0]));
        let words;
        if (!target) words = null;
        else if (!builtNew) {
          // An order nobody has listed: the right words, reversed.
          const rev = [...target.orders[0]].reverse();
          words = target.orders.some((o) => o.join(' ') === rev.join(' ')) ? target.orders[0] : rev;
        } else if (!decoyMarked) words = null; // tap every tile, decoys included
        else words = target.orders[0];
        if (!words) {
          const count = await page.locator('.tile-bank .tile').count();
          for (let k = 0; k < count; k++) await page.locator('.tile-bank .tile').nth(k).click();
        } else {
          for (const w of words) await page.locator('.tile-bank .tile:not(.used)', { has: page.locator('.tile-hanzi', { hasText: new RegExp(`^${w}$`) }) }).first().click();
        }
        await page.click('.actions button:has-text("Check")');
        const verdict = await page.textContent('.result .verdict');
        if (/saved for/.test(verdict)) {
          builtNew = true;
          await shot(page, '91-vocab-new-order');
        } else if (/^Right/.test(verdict)) builtRight = true;
        if (await page.locator('.tile-line .tile.decoy').count()) {
          if (!decoyMarked) await shot(page, '92-vocab-decoy');
          decoyMarked = true;
        }
        if (!words || words === target.orders[0] || !builtNew) builtNew = builtNew || (target && words !== target.orders[0] && /saved for|waiting/.test(verdict));
      } else {
        kinds.add(eyebrow);
        await page.locator('.option').first().click();
      }
      if (!tapped && (await page.locator('.breakdown .tile').count())) {
        await page.locator('.breakdown .tile').first().click();
        tapped = (await page.locator('.word-pop:not([hidden])').count()) === 1 && (await page.textContent('.word-pop')).length > 3;
        if (tapped) await shot(page, '93-vocab-tap-word');
      }
      await page.click('.result button:has-text("Continue")');
    }
    if (!(await page.locator('.summary').count())) await page.click('[aria-label="End session"]');
    await page.waitForSelector('.summary');
    check('Vocab session builds sentences and a pattern', kinds.has('build') && kinds.has('pattern'), [...kinds].join(', '));
    check('a right order is marked right', builtRight);
    check('an unlisted order of the right words is saved for her, not marked wrong', builtNew);
    check('a decoy word is pinpointed', decoyMarked);
    check('tapping a word shows its meaning', tapped);
    await page.waitForTimeout(2500);
    check('his new word order reaches the server as waiting for her', db.word_orders.some((r) => r.source === 'learner' && r.status === 'pending'), `${db.word_orders.length} rows`);
    const vocabLocal = await page.evaluate(({ uid }) => Object.keys(JSON.parse(localStorage.getItem(`cz:v1:${uid}:outbox`)).progress).filter((k) => k.endsWith('|vocab')).length, { uid });
    check('before the database update, Vocab progress waits on the phone and nothing else is held up', vocabLocal > 0 && !db.progress.some((r) => r.skill === 'vocab') && db.progress.length > 0, `${vocabLocal} waiting`);
    schema040 = true;
    await page.goto('http://localhost:5173/#/vocab');
    await page.reload();
    await page.waitForSelector('.pattern-list');
    await page.waitForTimeout(3000);
    check('after the database update, Vocab progress syncs', db.progress.some((r) => r.skill === 'vocab' && !r.item_id.startsWith('_bar')), `${db.progress.filter((r) => r.skill === 'vocab').length} rows`);
    check('no errors in the Vocab section', page.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|fetch|check constraint|status of 400/.test(e)).length === 0, page.errors.join(' | '));
    await ctx.close();
  }

  // ---- Her side sees his phrase of the day
  {
    const { ctx, page } = await newPhone();
    await signIn(page, 'her@example.com');
    await page.waitForSelector('text=Recordings');
    await page.waitForTimeout(1000);
    const pod = await page.locator('.pod').textContent().catch(() => '');
    check('her side shows what he will try to say today, and that she understood', /will try to say this to you today/.test(pod) && /understood/.test(pod), pod.slice(0, 120));
    await shot(page, '85-native-phrase-of-day');
    check('her list includes the words behind the app', (await page.locator('.section-title', { hasText: 'Words around the app' }).count()) === 1);
    check('her side lists word orders to check, including his', (await page.locator('.orders-card').count()) === 1 && (await page.locator('.order-row', { hasText: 'built this order' }).count()) >= 1);
    await shot(page, '94-native-word-orders');
    await page.locator('.order-row', { hasText: 'built this order' }).first().getByRole('button', { name: 'Natural', exact: true }).click();
    await page.waitForTimeout(2500);
    check('her "natural" approves his order on the server', db.word_orders.some((r) => r.source === 'learner' && r.status === 'approved'));

    // 0.5.0: "Not natural" lets her type how she'd say it, with a note.
    const row = page.locator('.order-row', { hasText: 'Suggested by the course' }).first();
    if (await row.count()) {
      await row.getByRole('button', { name: 'Not natural', exact: true }).click();
      await page.fill('.order-row form input[name="note"]', 'We say it the usual way');
      await page.click('.order-row form button:has-text("Save")');
      await page.waitForTimeout(2500);
      await shot(page, '95-native-order-fix');
      check('her fix for an order is saved: rejected with her version and note, her version approved',
        db.word_orders.some((r) => r.status === 'rejected' && r.fix_text && r.note === 'We say it the usual way') &&
        db.word_orders.some((r) => r.source === 'native' && r.status === 'approved'),
        JSON.stringify(db.word_orders.filter((r) => r.status === 'rejected').slice(0, 1)));
    } else check('her fix for an order is saved', false, 'no course-suggested order to check');

    // 0.6.0: what he learnt today, so she can use it; her verdicts feed his practice.
    const newRows = page.locator('.new-today .new-row');
    check('her side lists what he learnt today', (await newRows.count()) > 0 && db.learnt_items.length > 0, `${await newRows.count()} shown, ${db.learnt_items.length} on the server`);
    await shot(page, '96-native-new-today');
    const firstNew = newRows.first();
    await firstNew.getByRole('button', { name: 'Right', exact: true }).click();
    await firstNew.locator('input[name="note"]').fill('Sounded natural');
    await firstNew.locator('button:has-text("Send")').click();
    await page.locator('.pod .heard').getByRole('button', { name: 'Not right', exact: true }).click();
    await page.locator('.pod .heard button:has-text("Send")').click();
    await page.waitForTimeout(2500);
    await shot(page, '97-native-heard');
    const noahId = USERS['noah@example.com'].id;
    check('her verdicts reach the server for his side', db.heard_checks.length === 2 && db.heard_checks.every((r) => r.learner_id === noahId) && db.heard_checks.some((r) => r.verdict === 'right' && r.note === 'Sounded natural') && db.heard_checks.some((r) => r.verdict === 'wrong'), JSON.stringify(db.heard_checks.map((r) => [r.item_id, r.verdict])));
    check('her side shows what she said', (await page.locator('.heard-done').count()) >= 2);

    // 0.6.0: something she has already checked isn't asked again.
    await page.goto('http://localhost:5173/#/record/t01-006');
    await page.waitForSelector('.record-card');
    await page.click("text=Yes, that's how I'd say it");
    await page.click('text=Save and next');
    await page.waitForFunction(() => !location.hash.includes('t01-006'));
    await page.goto('http://localhost:5173/#/');
    await page.waitForSelector('.rec-row');
    check('checked but not yet recorded shows as "Record only"', (await page.locator('a.rec-row[href="#/record/t01-006"] .badge', { hasText: 'Record only' }).count()) === 1);
    await page.goto('http://localhost:5173/#/record/t01-006');
    await page.waitForSelector('.record-card');
    check('opening it again does not ask about the wording again', (await page.locator('.wording-done').isVisible()) && !(await page.locator('.wording').isVisible()));
    await shot(page, '98-native-record-only');
    await page.goto('http://localhost:5173/#/');
    await page.waitForSelector('.rec-row');

    // 0.5.0: she can check and fix word meanings.
    check('her side lists word meanings to check', (await page.locator('.meanings-card .order-row').count()) > 0);
    await page.locator('.meanings-card .order-row').first().getByRole('button', { name: 'Fix', exact: true }).click();
    await page.fill('.meanings-card form input[aria-label="Better meaning"]', 'her better meaning');
    await page.click('.meanings-card form button:has-text("Save")');
    await page.waitForTimeout(1500);
    check('her word-meaning fix is saved', db.item_native.some((r) => r.item_id.startsWith('g:') && r.english_override === 'her better meaning'));
    check('no errors on her side after fixes', page.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e)).length === 0, page.errors.join(' | '));
    await ctx.close();
  }

  // ---- His side gets her verdicts (0.6.0)
  {
    const { ctx, page } = await newPhone();
    await signIn(page, 'noah@example.com');
    await page.waitForSelector('.tierbar');
    await page.waitForTimeout(3000);
    const fromHer = () => db.review_log.filter((r) => r.detail && r.detail.source === 'valerie-heard');
    check('her verdicts count in his practice', fromHer().length === 2, `${fromHer().length} entries`);
    const wrong = db.heard_checks.find((r) => r.verdict === 'wrong');
    const p = db.progress.find((r) => r.item_id === wrong.item_id && r.skill === 'speaking');
    check('"not right" puts it in Struggling without lowering it', !!(p && p.state.flagged));
    check('Today shows what she heard, with her note', (await page.locator('.from-her .heard-item').count()) === 2 && (await page.textContent('.from-her')).includes('Sounded natural'));
    check('the phrase of the day shows her verdict', /heard you say it/.test(await page.textContent('.pod')));
    await shot(page, '99-today-from-her');
    await page.reload();
    await page.waitForSelector('.tierbar');
    await page.waitForTimeout(3000);
    check('each verdict counts once', fromHer().length === 2, `${fromHer().length} entries`);
    check('no errors on his side', page.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e)).length === 0, page.errors.join(' | '));
    await ctx.close();
  }

} catch (e) {
  console.error(e);
  check('test run completed without crashing', false, e.message);
} finally {
  await browser.close();
  server.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
