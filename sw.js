// Service worker: makes the app open offline.
// Strategy: network first for the app's own files (so updates arrive straight away),
// falling back to the cached copy when offline. Supabase requests are never cached here.
// Progress is never stored in these caches, so clearing them can't lose progress.

const VERSION = '0.8.1';
const SHELL_CACHE = `cz-shell-${VERSION}`;
const KEEP = new Set([SHELL_CACHE, 'cz-audio-v1']);
const SHELL = [
  './',
  'index.html',
  'styles.css?v=0.8.1',
  'config.js?v=0.8.1',
  'vendor/supabase.js',
  'src/app.js?v=0.8.1',
  'src/api.js',
  'src/audio.js',
  'src/content.js',
  'src/formats.js',
  'src/labels.js',
  'src/labelview.js',
  'src/pod.js',
  'src/syllables.js',
  'src/pitch.js',
  'src/progress.js',
  'src/router.js',
  'src/session.js',
  'src/speech.js',
  'src/sfx.js',
  'src/silence.js',
  'src/spelling.js',
  'src/srs.js',
  'src/store.js',
  'src/tones.js',
  'src/ui.js',
  'src/wordlist.js',
  'src/views/exercises.js',
  'src/views/import.js',
  'src/words.js',
  'src/views/learner.js',
  'src/views/native.js',
  'src/views/practice.js',
  'src/views/vocab.js',
  'src/vocab.js',
  'src/writing.js',
  'vendor/hanzi-writer.js',
  'content/syllabus.json',
  'manifest.webmanifest',
  'art/bamboo.svg',
  'art/cloud.svg',
  'art/corner-bl.svg',
  'art/corner-br.svg',
  'art/corner-tl.svg',
  'art/corner-tr.svg',
  'art/curl.svg',
  'art/dragon.svg',
  'art/landscape.svg',
  'art/plum.svg',
  'icons/favicon-48.png',
  'icons/apple-touch-icon.png',
  'icons/icon-maskable-512.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});
