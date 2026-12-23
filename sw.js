/**
 * Hors connexion : réseau d'abord (pour avoir les mises à jour), copie locale sinon.
 * Tous les tracés sont gardés dès l'installation, pour écrire sans connexion.
 */
const CACHE = 'studyai-chinois-v1';
const STROKES = Array.from({ length: 64 }, (_, i) => `strokes/${i}.json`);

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(STROKES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

async function answer(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const isOwnFile = new URL(event.request.url).origin === self.location.origin;
  if (event.request.method === 'GET' && isOwnFile) event.respondWith(answer(event.request));
});
