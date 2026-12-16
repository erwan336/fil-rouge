// Service worker : l'appli se charge depuis le réseau (version à jour) ;
// hors connexion, on affiche la dernière version enregistrée : pages, scripts, données des lignes
// et morceaux de carte déjà vus (fond de carte gardé sur l'appareil, 1500 morceaux au plus).
const CACHE = 'aq-v9-build', MAP = 'aq-carte-v1', OFF = 'aq-carte-off', MAX = 1500;
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/img/icon-192.png', '/img/icon-512.png',
  '/css/abidjan.css', '/css/portail.css', '/js/icons.js', '/js/abidjan-communes.js', '/js/contours.js', '/js/daloa-quartiers.js', '/js/daloa.js',
  '/js/villes-zones.js', '/js/villes-centre.js', '/js/config.js', '/js/cookies.js', '/js/occsol.js', '/js/i18n.js', '/js/abidjan.js', '/js/abidjan-live.js', '/js/visites.js', '/js/iti-glow.js', '/js/sotra.js', '/js/ville.js',
  '/js/reseaux.js', '/js/filtre-commune.js', '/js/daloa-transport.js', '/js/portail.js', '/js/course3d.js', '/js/course.js', '/vendor/maplibre-gl.js', '/vendor/maplibre-gl.css', '/vendor/three.min.js',
  '/data/sotra.json', '/data/ville.json', '/data/reseaux.json', '/data/reseaux-trajets.json'];
const MAP_HOSTS = ['tiles.openfreemap.org', 'server.arcgisonline.com', 'planetarycomputer.microsoft.com', 'ic.imagery1.arcgis.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'api.fontshare.com', 'cdn.fontshare.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MAP && k !== OFF).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// tuile téléchargée avec une ancienne version d'OpenFreeMap : même z/x/y
async function offTile(u) { const m = u.pathname.match(/^\/planet\/[^/]+(\/\d+\/\d+\/\d+\.pbf)$/); if (!m) return null;
  const c = await caches.open(OFF), k = (await c.keys()).find(q => q.url.endsWith(m[1])); return k ? c.match(k) : null; }
async function trim() { const c = await caches.open(MAP), ks = await c.keys(); for (let i = 0; i < ks.length - MAX; i++) await c.delete(ks[i]); }

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('/') : Response.error()))));
  } else if (MAP_HOSTS.includes(u.hostname)) {
    // fond de carte : réseau d'abord, sinon le morceau déjà vu
    e.respondWith(fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(MAP).then(c => c.put(r, copy)).then(() => Math.random() < .05 && trim()); }
      return res;
    }).catch(() => caches.match(r.url).then(m => m || offTile(u)).then(m => m || Response.error())));
  }
});
