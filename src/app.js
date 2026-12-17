// Boot, sign-in and the app shell.

import { h, button, icon, toast } from './ui.js';
import * as api from './api.js';
import * as store from './store.js';
import { mergeStarterWords } from './words.js';
import { route as addRoute, render, navigate, setFallback } from './router.js';
import { renderToday, renderTopics, renderTopic, renderWords, renderYou, renderCheck } from './views/learner.js';
import { renderPractice } from './views/practice.js';
import { renderVocab, renderVocabPractice } from './views/vocab.js';
import { renderNativeHome, renderRecord } from './views/native.js';
import { installTaps } from './sfx.js';
import { labeler, installLongPress } from './labelview.js';

installTaps();
installLongPress();

const root = document.getElementById('app');

function shell(active, tabs) {
  const main = h('main.page', { id: 'main', tabindex: '-1' });
  const L = labeler();
  const nav = h('nav.tabbar', { 'aria-label': 'Main' },
    tabs.map((t) => h('a.tab', { href: t.href, 'aria-current': t.id === active ? 'page' : null }, icon(t.icon), h('span', t.key ? L(t.key, t.label) : t.label)))
  );
  const banner = statusBanner();
  root.replaceChildren(h('div.shell', banner, main, nav));
  return main;
}

function statusBanner() {
  if (store.state.storageError) {
    return h('div.banner.banner-error', { role: 'alert' }, store.state.storageError === 'full'
      ? "This phone's storage for the app is full, so new answers may not be kept if the app closes. Stay online so they reach the server, and tell Claude."
      : "The app couldn't save to this phone just now. Stay online so your answers reach the server.");
  }
  if (!store.state.online) return h('div.banner', 'Offline. Everything you do is saved on this phone and syncs later.');
  return null;
}

const LEARNER_TABS = [
  { id: 'today', href: '#/', icon: 'home', label: 'Today', key: 'tab:today' },
  { id: 'topics', href: '#/topics', icon: 'book', label: 'Topics', key: 'tab:topics' },
  { id: 'vocab', href: '#/vocab', icon: 'vocab', label: 'Vocab', key: 'tab:vocab' },
  { id: 'words', href: '#/words', icon: 'words', label: 'Words', key: 'tab:words' },
  { id: 'you', href: '#/you', icon: 'person', label: 'You', key: 'tab:you' },
];
const NATIVE_TABS = [
  { id: 'record', href: '#/', icon: 'mic', label: 'Record' },
  { id: 'you', href: '#/you', icon: 'person', label: 'You' },
];

function isNative() {
  return store.state.member && store.state.member.role === 'native';
}

function setupRoutes() {
  const route = (pattern, view) => addRoute(pattern, (p) => (store.state.member ? view(p) : null));
  route('/', () => (isNative() ? renderNativeHome(shell('record', NATIVE_TABS)) : renderToday(shell('today', LEARNER_TABS))));
  route('/topics', () => renderTopics(shell('topics', LEARNER_TABS)));
  route('/topic/:id', (p) => renderTopic(shell('topics', LEARNER_TABS), p));
  route('/words', () => renderWords(shell('words', LEARNER_TABS)));
  route('/words/check', () => renderCheck(shell('words', LEARNER_TABS)));
  route('/you', () => renderYou(shell('you', isNative() ? NATIVE_TABS : LEARNER_TABS)));
  route('/practice', (p) => renderPractice(root, p));
  route('/vocab', () => renderVocab(shell('vocab', LEARNER_TABS)));
  route('/vocab/practice', () => renderVocabPractice(root));
  route('/record/:id', (p) => (isNative() ? renderRecord(shell('record', NATIVE_TABS), p) : navigate('#/')));
  setFallback(() => navigate('#/'));
}

function renderLogin(message) {
  const form = h('form.login', {
    onsubmit: async (e) => {
      e.preventDefault();
      const d = new FormData(form);
      btn.disabled = true;
      try {
        const { session } = await api.signIn(String(d.get('email')).trim(), String(d.get('password')));
        await startSignedIn(session);
      } catch (err) {
        btn.disabled = false;
        error.textContent = /invalid/i.test(err.message) ? 'That email and password did not match.' : err.message;
      }
    },
  },
    h('div.brand', h('div.brand-mark', { 'aria-hidden': 'true' }, '粵'), h('h1', 'Cantonese'), h('p.meta', 'Speak it the way they really say it.')),
    h('label.field', h('span.field-label', 'Email'), h('input.input', { name: 'email', type: 'email', autocomplete: 'username', required: true })),
    h('label.field', h('span.field-label', 'Password'), h('input.input', { name: 'password', type: 'password', autocomplete: 'current-password', required: true })),
    h('p.error', { role: 'alert' }, message || '')
  );
  const error = form.querySelector('.error');
  const btn = button('Sign in', null, { type: 'submit' });
  form.append(h('div.actions', btn));
  root.replaceChildren(h('div.login-wrap', form));
}

function renderNotConfigured() {
  root.replaceChildren(h('div.login-wrap', h('div.login',
    h('h1', 'Almost there'),
    h('p', 'This copy of the app is not connected to its database yet. Fill in config.js with your Supabase project URL and publishable key (see README.md, step 3).')
  )));
}

function renderNotMember() {
  root.replaceChildren(h('div.login-wrap', h('div.login',
    h('h1', 'Account not on the list'),
    h('p', `${store.state.user.email} is signed in but isn't one of the two allowed accounts. Check the emails in supabase/schema.sql, run it again, then reopen the app.`),
    h('div.actions', button('Sign out', async () => {
      await api.signOut();
      location.reload();
    }, { kind: 'secondary' }))
  )));
}

async function startSignedIn(session) {
  root.replaceChildren(h('div.loading', 'Loading…'));
  await store.startUser(session);
  if (!store.state.member) {
    if (store.state.syncError && !store.state.online) return renderLogin('You seem to be offline. Connect once to finish signing in.');
    if (store.state.syncError) {
      toast(store.state.syncError, { kind: 'error', ms: 8000 });
    }
    return renderNotMember();
  }
  store.updateBars();
  render();
  // One-off: bring in the words from Noah's notebook (skips any already there).
  mergeStarterWords()
    .then((n) => n && toast(`Added ${n} of your words. Check them under Words.`, { ms: 6000 }))
    .catch((e) => console.warn('Word merge will retry next time', e));
}

async function boot() {
  try {
    await store.loadSyllabus();
  } catch (e) {
    root.replaceChildren(h('div.loading', "Couldn't load the course content. Check your connection and reopen the app."));
    return;
  }
  if (!api.configured()) return renderNotConfigured();
  setupRoutes();
  // Re-render overview screens when a sync brings new data. Screens with forms or a session in
  // progress keep their own state and are left alone.
  let storageWarned = null;
  store.onChange(() => {
    // A failed save to the phone is shown wherever he is, even mid-session.
    if (store.state.storageError && storageWarned !== store.state.storageError) {
      storageWarned = store.state.storageError;
      toast("Couldn't save to this phone. Stay online so your answers reach the server.", { kind: 'error', ms: 8000 });
    }
    if (!store.state.storageError) storageWarned = null;
    const p = location.hash || '#/';
    // Not while she (or he) is part-way through a form on the page: a refresh would lose it.
    const busyForm = document.querySelector('#main form:not([hidden])');
    if (['#/', '#', '#/topics', '#/you', '#/vocab'].includes(p) && store.state.member && !busyForm) {
      const scrollY = window.scrollY;
      render();
      window.scrollTo(0, scrollY);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && store.state.user) store.syncAll();
  });
  // Her side keeps up with his day while it's open (today's phrase, what he has just learnt).
  setInterval(() => {
    if (document.visibilityState === 'visible' && store.state.user && store.state.member && store.state.member.role === 'native') store.syncAll();
  }, 120000);
  const session = await api.currentSession();
  if (!session) return renderLogin();
  await startSignedIn(session);
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) {
          toast('A new version is ready. It will load next time you open the app.', { ms: 5000 });
        }
      });
    });
  });
}

boot();
