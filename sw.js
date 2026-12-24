// Guarda la página y las teselas del mapa base para que el mapa abra sin conexión.
const PAG = 'df02-pagina', TES = 'df02-teselas';
self.addEventListener('install', e => e.waitUntil(caches.open(PAG).then(c => c.add('./')).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== PAG && x !== TES).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const conLimite = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('lento')), ms))]);
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  const u = new URL(q.url);
  if (u.origin === location.origin) {
    // La página: primero la red (para recibir cambios); si no hay o tarda, la copia guardada.
    const clave = q.mode === 'navigate' ? './' : q;
    e.respondWith(conLimite(fetch(q), 5000).then(r => { if (r.ok) { const c = r.clone(); caches.open(PAG).then(x => x.put(clave, c)); } return r; })
      .catch(() => caches.open(PAG).then(c => c.match(clave, { ignoreSearch: true })).then(r => r || Response.error())));
  } else if (/(^|\.)arcgisonline\.com$|(^|\.)tile\.openstreetmap\.org$/.test(u.hostname)) {
    // Teselas: primero la copia guardada; lo que se ve con conexión se va guardando.
    e.respondWith(caches.open(TES).then(c => c.match(q.url).then(m => m || fetch(q).then(r => { if (r.ok) c.put(q.url, r.clone()); return r; }))));
  }
});
