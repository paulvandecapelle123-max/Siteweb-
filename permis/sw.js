// Mode hors ligne : tout est mis en cache à l'installation. En ligne, la version récente est préférée.
// tests/horsligne.test.mjs vérifie que cette liste contient bien tous les fichiers de l'application.
const CACHE = 'permis-b-3';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/app.js', 'js/logique.js', 'js/session.js', 'js/sauvegarde.js', 'js/scenes.js', 'js/panneaux.js', 'js/panneaux-traces.js',
  'fonts/overpass-latin-400-normal.woff2', 'fonts/overpass-latin-700-normal.woff2', 'fonts/overpass-latin-900-normal.woff2', 'icons/icone.svg', 'icons/icone-180.png', 'icons/icone-192.png', 'icons/icone-512.png',
  'data/chapitres.json', 'data/cartes.json', 'data/questions/01.json', 'data/questions/02.json', 'data/questions/03.json', 'data/questions/04.json', 'data/questions/05.json', 'data/questions/06.json', 'data/questions/07.json', 'data/questions/08.json', 'data/questions/09.json', 'data/questions/10.json', 'data/questions/11.json', 'data/questions/12.json', 'data/questions/13.json', 'data/questions/14.json', 'data/questions/15.json', 'data/questions/16.json', 'data/questions/17.json', 'data/lecons/01.json', 'data/lecons/02.json', 'data/lecons/03.json', 'data/lecons/04.json', 'data/lecons/05.json', 'data/lecons/06.json', 'data/lecons/07.json', 'data/lecons/08.json', 'data/lecons/09.json', 'data/lecons/10.json', 'data/lecons/11.json', 'data/lecons/12.json', 'data/lecons/13.json', 'data/lecons/14.json', 'data/lecons/15.json', 'data/lecons/16.json', 'data/lecons/17.json'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('permis-b-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const reseau = fetch(e.request).then((r) => { if (r.ok) { const copie = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copie))); } return r; });
  const cache = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  // Réseau lent (plus de 3 s) ou absent : on sert la copie locale.
  e.respondWith(Promise.race([reseau, new Promise((_, non) => setTimeout(non, 3000))]).catch(async () => (await cache()) || reseau));
});
