// Keeps a copy of the whole app on the device, so it works with no internet.
// CACHE changes on every release: tools/build-offline-list.mjs writes the two lines below.
const CACHE = 'tutor-089413af9bc8';
const FILES = ["./","css/app.css","data/bands.json","data/learners/awa.json","data/learners/congo-bac-d.json","data/learners/congo-bepc.json","data/learners/congo-cm1.json","data/learners/congo-cp2.json","data/learners/daniel.json","data/learners/index.json","data/learners/zion.json","data/packs/congo-bac-d.json","data/packs/congo-bepc.json","data/packs/congo-cm1.json","data/packs/congo-cp2.json","data/packs/ireland-junior-cycle.json","data/programmes/anywhere.json","data/programmes/burkina-faso.json","data/programmes/congo.json","data/programmes/england.json","data/programmes/france.json","data/programmes/index.json","data/programmes/ireland.json","data/programmes/usa.json","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","index.html","js/app.js","js/buddy.js","js/edition.js","js/exam.js","js/i18n.js","js/lang/en.js","js/lang/fr.js","js/learn.js","js/old-phones.js","js/packs.js","js/school.js","js/screens/class.js","js/screens/day.js","js/screens/games.js","js/screens/grown.js","js/screens/home.js","js/screens/practice.js","js/screens/studio.js","js/skills.js","js/speech.js","js/store.js","js/tutor.js","js/ui.js","js/util.js","js/worlds.js","manifest.webmanifest"];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tutor-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/ai/')) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(page ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
