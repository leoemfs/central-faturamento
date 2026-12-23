/* Abertura sem internet. Com internet, busca sempre a versão publicada e atualiza a cópia guardada.
   O endereço leoemfs.github.io é dividido com outros projetos: mexe só na cópia com o nome abaixo. */
const COPIA = 'central-faturamento-app';
const ARQUIVOS = ['./', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const chave = e.request.mode === 'navigate' ? self.registration.scope : e.request;
  e.respondWith((async () => {
    const c = await caches.open(COPIA);
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) await c.put(chave, r.clone()); return r; }
    catch (err) { const g = await c.match(chave); if (g) return g; throw err; }
  })());
});
