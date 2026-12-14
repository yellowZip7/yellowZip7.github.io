// Offline support: cache every game file on install, then serve from the cache first.
const CACHE = 'hope-kingdom-flat-56407ce1f8';
const FILES = [
  "./atlas.json",
  "./atlas.png",
  "./atlas_grey.png",
  "./buildings.js",
  "./clock.js",
  "./combat.js",
  "./config.js",
  "./creatures.js",
  "./hud.js",
  "./icon-192.png",
  "./icon-512.png",
  "./index.html",
  "./input.js",
  "./items.js",
  "./king.js",
  "./land.js",
  "./main.js",
  "./manifest.webmanifest",
  "./people.js",
  "./pips.js",
  "./renderer.js",
  "./rng.js",
  "./screens.js",
  "./spirit.js",
  "./sprite-names.js",
  "./sprites-meta.js",
  "./sprites.js",
  "./state.js",
  "./step.js",
  "./town.js"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
