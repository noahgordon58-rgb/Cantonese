// All talk with Supabase lives here, so the rest of the app never touches the network directly.

let client = null;

export function configured() {
  const c = window.APP_CONFIG || {};
  return !!(c.supabaseUrl && c.supabaseKey && !c.supabaseUrl.includes('YOUR-PROJECT') && !c.supabaseKey.startsWith('YOUR-'));
}

export function sb() {
  if (!client) {
    const c = window.APP_CONFIG;
    client = window.supabase.createClient(c.supabaseUrl, c.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }
  return client;
}

function check({ data, error }, what) {
  if (error) {
    const e = new Error(`${what}: ${error.message || error}`);
    e.cause = error;
    throw e;
  }
  return data;
}

// ---- Auth ------------------------------------------------------------------

export async function currentSession() {
  const { data } = await sb().auth.getSession();
  return data.session;
}

export async function signIn(email, password) {
  return check(await sb().auth.signInWithPassword({ email, password }), 'Sign in');
}

export async function signOut() {
  await sb().auth.signOut();
}

export async function fetchMembers() {
  return check(await sb().from('members').select('user_id, role, display_name'), 'Loading members');
}

// ---- Content layers ---------------------------------------------------------

export async function fetchNative() {
  return check(await sb().from('item_native').select('*'), 'Loading her recordings');
}

export async function saveNative(row) {
  return check(await sb().from('item_native').upsert(row, { onConflict: 'item_id' }).select().single(), 'Saving');
}

export async function fetchOwnItems() {
  return check(await sb().from('learner_items').select('*').order('created_at'), 'Loading your words');
}

export async function insertOwnItems(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i += 200) {
    out.push(...check(await sb().from('learner_items').upsert(rows.slice(i, i + 200), { onConflict: 'id' }).select(), 'Saving words'));
  }
  return out;
}

export async function updateOwnItem(id, patch) {
  return check(await sb().from('learner_items').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id).select().single(), 'Saving word');
}

// ---- Learner data -----------------------------------------------------------

export async function fetchProgress() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const chunk = check(await sb().from('progress').select('item_id, skill, best_stage, state, updated_at').range(from, from + 999), 'Loading progress');
    rows.push(...chunk);
    if (chunk.length < 1000) break;
  }
  return rows;
}

export async function upsertProgress(rows) {
  for (let i = 0; i < rows.length; i += 500) {
    check(await sb().from('progress').upsert(rows.slice(i, i + 500), { onConflict: 'user_id,item_id,skill' }), 'Saving progress');
  }
}

export async function insertLog(rows) {
  for (let i = 0; i < rows.length; i += 500) {
    check(await sb().from('review_log').upsert(rows.slice(i, i + 500), { onConflict: 'id', ignoreDuplicates: true }), 'Saving history');
  }
}

export async function fetchNotes() {
  return check(await sb().from('learner_notes').select('item_id, soundalike, updated_at'), 'Loading notes');
}

export async function upsertNotes(rows) {
  check(await sb().from('learner_notes').upsert(rows, { onConflict: 'user_id,item_id' }), 'Saving notes');
}

export async function fetchLog() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const chunk = check(await sb().from('review_log').select('*').order('at').range(from, from + 999), 'Loading history');
    rows.push(...chunk);
    if (chunk.length < 1000) break;
  }
  return rows;
}

// ---- Phrase of the day --------------------------------------------------------
// Shared between the two of them: he writes, both read. Needs the phrase_of_day table from
// supabase/schema.sql (added in 0.3.0); callers cope with it missing.

export async function fetchPhraseOfDay() {
  return check(await sb().from('phrase_of_day').select('*').order('day', { ascending: false }).limit(120), 'Loading phrase of the day');
}

export async function upsertPhraseOfDay(rows) {
  check(await sb().from('phrase_of_day').upsert(rows, { onConflict: 'learner_id,day' }), 'Saving phrase of the day');
}

// ---- Word orders (Vocab, added in 0.4.0) ------------------------------------------
// Needs the word_orders table from supabase/schema.sql; callers cope with it missing.

export async function fetchWordOrders() {
  return check(await sb().from('word_orders').select('*'), 'Loading word orders');
}

/** learnerOnly: he can only add new orders, so a resend of one already saved is skipped, not updated. */
export async function upsertWordOrders(rows, { learnerOnly = false } = {}) {
  check(await sb().from('word_orders').upsert(rows, { onConflict: 'id', ignoreDuplicates: learnerOnly }), 'Saving word orders');
}

// ---- Her side: what he learnt, and what she heard (added in 0.6.0) --------------------
// Need the learnt_items and heard_checks tables from supabase/schema.sql; callers cope with them missing.

export async function fetchLearnt(sinceDay) {
  return check(await sb().from('learnt_items').select('*').gte('day', sinceDay).order('day', { ascending: false }).limit(500), 'Loading new phrases');
}

/** First day wins: a resend of one already saved is skipped, not updated. */
export async function upsertLearnt(rows) {
  check(await sb().from('learnt_items').upsert(rows, { onConflict: 'learner_id,item_id', ignoreDuplicates: true }), 'Saving new phrases');
}

export async function fetchHeardChecks() {
  return check(await sb().from('heard_checks').select('*').order('at', { ascending: false }).limit(500), 'Loading what she heard');
}

export async function insertHeardChecks(rows) {
  check(await sb().from('heard_checks').upsert(rows, { onConflict: 'id', ignoreDuplicates: true }), 'Saving what you heard');
}

// ---- Audio ------------------------------------------------------------------

const AUDIO_CACHE = 'cz-audio-v1';

export function extensionFor(mime) {
  if (/mp4|m4a|aac/.test(mime)) return 'm4a';
  if (/webm/.test(mime)) return 'webm';
  if (/ogg/.test(mime)) return 'ogg';
  if (/wav/.test(mime)) return 'wav';
  return 'bin';
}

export async function uploadAudio(itemId, kind, blob) {
  const path = `${itemId}/${kind}-${Date.now()}.${extensionFor(blob.type)}`;
  check(await sb().storage.from('recordings').upload(path, blob, { contentType: blob.type || 'application/octet-stream', upsert: false }), 'Uploading recording');
  await cacheAudio(path, blob);
  return path;
}

async function cacheAudio(path, blob) {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(AUDIO_CACHE);
    await cache.put(`/__audio/${path}`, new Response(blob, { headers: { 'Content-Type': blob.type } }));
  } catch {
    /* cache is a speed-up only */
  }
}

const blobMemo = new Map();

/** Get a recording as a Blob: memory, then the offline cache, then Supabase. Paths never change content. */
export async function audioBlob(path) {
  if (blobMemo.has(path)) return blobMemo.get(path);
  let blob = null;
  if ('caches' in window) {
    try {
      const hit = await (await caches.open(AUDIO_CACHE)).match(`/__audio/${path}`);
      if (hit) blob = await hit.blob();
    } catch {
      /* fall through to network */
    }
  }
  if (!blob) {
    blob = check(await sb().storage.from('recordings').download(path), 'Loading recording');
    await cacheAudio(path, blob);
  }
  blobMemo.set(path, blob);
  return blob;
}
