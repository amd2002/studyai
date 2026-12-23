/**
 * L'app s'ouvre depuis le téléphone, sans attendre le réseau.
 * La version suivante est téléchargée en arrière-plan et sert à l'ouverture d'après.
 */
const CACHE = 'studyai-chinois-v2';
const APP = ['./', 'manifest.webmanifest', 'icon.png'];
/** Les nouveaux cours doivent arriver tout de suite quand il y a du réseau. */
const NETWORK_FIRST = ['courses.json'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

async function download(request, cache) {
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function fromNetworkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    return await download(request, cache);
  } catch (error) {
    const saved = await cache.match(request);
    if (saved) return saved;
    throw error;
  }
}

async function fromPhoneFirst(event) {
  const cache = await caches.open(CACHE);
  const isPage = event.request.mode === 'navigate';
  const request = isPage ? new Request('./') : event.request;
  const saved = await cache.match(request);
  if (!saved) return download(request, cache);
  // Les tracés ne changent jamais : inutile de les télécharger à nouveau.
  if (isPage) event.waitUntil(download(request, cache).catch(() => {}));
  return saved;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const isNetworkFirst = NETWORK_FIRST.some((name) => url.pathname.endsWith(`/${name}`));
  event.respondWith(isNetworkFirst ? fromNetworkFirst(event.request) : fromPhoneFirst(event));
});
