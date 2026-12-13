// Service worker do Paraty sem luz: o app abre mesmo com internet ruim ou caindo,
// comum durante falta de luz. Dados (Supabase) sempre vão à rede.
const VERSAO = 'v1';
const APP = `app-${VERSAO}`;
const MAPA = 'mapa-v1';
const MAX_TILES = 1500;
const BASE = new URL(self.registration.scope).pathname; // termina com '/'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll([BASE, `${BASE}maplibre/maplibre-gl-worker.mjs`])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('app-') && k !== APP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') return e.respondWith(redePrimeiro(req));
    if (url.pathname.startsWith(BASE)) return e.respondWith(cachePrimeiro(req, APP));
    return;
  }
  if (url.hostname === 'tiles.openfreemap.org') e.respondWith(cacheEAtualiza(req));
});

async function redePrimeiro(req) {
  const cache = await caches.open(APP);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) || (await cache.match(BASE)) || Response.error();
  }
}

async function cachePrimeiro(req, nome) {
  const cache = await caches.open(nome);
  const salvo = await cache.match(req);
  if (salvo) return salvo;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function cacheEAtualiza(req) {
  const cache = await caches.open(MAPA);
  const salvo = await cache.match(req);
  const rede = fetch(req)
    .then(async (res) => {
      if (res.ok) {
        await cache.put(req, res.clone());
        const chaves = await cache.keys();
        if (chaves.length > MAX_TILES) await Promise.all(chaves.slice(0, chaves.length - MAX_TILES).map((k) => cache.delete(k)));
      }
      return res;
    })
    .catch(() => salvo || Response.error());
  return salvo || rede;
}
