// Hash router: #/path?query. Views return an optional cleanup function.

const routes = [];
let cleanup = null;
let fallback = null;

export function route(pattern, view) {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)'))}$`);
  routes.push({ re, keys, view });
}

export function setFallback(view) {
  fallback = view;
}

export function navigate(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

export function current() {
  const raw = location.hash.slice(1) || '/';
  const [path, query = ''] = raw.split('?');
  return { path, params: Object.fromEntries(new URLSearchParams(query)) };
}

export function render() {
  const { path, params } = current();
  if (cleanup) {
    try {
      cleanup();
    } catch (e) {
      console.error(e);
    }
    cleanup = null;
  }
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      cleanup = r.view(params) || null;
      return;
    }
  }
  if (fallback) cleanup = fallback(params) || null;
}

window.addEventListener('hashchange', render);
