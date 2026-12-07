/* Service worker do painel OWG Admin
   - Guarda o "shell" da aplicação para abrir offline/instantaneamente
   - Nunca guarda respostas da base de dados (Supabase) nem de outros domínios */
const VERSION = 'owg-admin-v2';
const SHELL = [
  './', './index.html', './admin.css', './admin.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  '../js/config.js', '../js/data.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;          // Supabase, Unsplash, etc.: direto à rede

  // Stale-while-revalidate para o shell: abre já com a cópia local e atualiza em segundo plano
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
