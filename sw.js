/* Service worker da Oficina de Ideias 3D. A versão muda sozinha a cada build. */
const VERSAO = 'oficina3d-fca61cde85';
const BASE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
/* bibliotecas de fora: guardadas logo, para criar modelos 3D sem internet */
const FORA = [
  'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js',
  'https://cdn.jsdelivr.net/npm/earcut@2.2.4/dist/earcut.min.js'
];
const HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSAO);
    await c.addAll(BASE);
    await Promise.all(FORA.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  /* a página: primeiro a rede (para teres sempre a versão nova), sem rede usa a guardada */
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(r);
        if (res.ok) (await caches.open(VERSAO)).put('index.html', res.clone());
        return res;
      } catch (err) {
        return (await caches.match('index.html')) || Response.error();
      }
    })());
    return;
  }
  /* ícones, letras e bibliotecas: usa a cópia guardada, e vai buscar se faltar */
  if (u.origin === location.origin || HOSTS.includes(u.hostname)) {
    e.respondWith((async () => {
      const hit = await caches.match(r, { ignoreVary: true });
      if (hit) return hit;
      try {
        const res = await fetch(r);
        if (res.ok || res.type === 'opaque') (await caches.open(VERSAO)).put(r, res.clone());
        return res;
      } catch (err) {
        return Response.error();
      }
    })());
  }
});
