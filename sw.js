// Learners Pro service worker: cache-first for versioned shell + on-demand subject packs.
// Version comes from sw-manifest.json (written by tools/build.py); old caches are removed on activate.
const PREFIX = 'learners-studio-';
let VERSION = null;
async function manifest() { const r = await fetch('sw-manifest.json', { cache: 'no-store' }); return r.json(); }
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const m = await manifest(); VERSION = m.version;
    const c = await caches.open(PREFIX + m.version);
    await c.addAll(['./', ...m.shell]);
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const m = await manifest().catch(() => null); if (m) VERSION = m.version;
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== PREFIX + VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});
async function current() { if (!VERSION) { const ks = (await caches.keys()).filter(k => k.startsWith(PREFIX)); VERSION = ks.length ? ks[ks.length - 1].slice(PREFIX.length) : 'boot'; } return caches.open(PREFIX + VERSION); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('sw-manifest.json')) return;
  e.respondWith((async () => {
    const c = await current();
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { return (await c.match('./')) || new Response('Offline', { status: 503 }); }
  })());
});
self.addEventListener('message', e => {
  if (e.data === 'repair') e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX)) await caches.delete(k);
    const m = await manifest(); VERSION = m.version; const c = await caches.open(PREFIX + m.version);
    await c.addAll(['./', ...m.shell, ...m.lazy]);
    e.source && e.source.postMessage('repaired');
  })());
  if (e.data === 'cache-all') e.waitUntil((async () => { const m = await manifest(); const c = await current(); await c.addAll(m.lazy); e.source && e.source.postMessage('cached-all'); })());
});
