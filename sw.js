/**
 * L'app s'ouvre depuis le téléphone, sans attendre le réseau.
 * L'app surveille les nouvelles versions et les demande avec `cache: 'reload'` (updates.js).
 */
const CACHE = 'studyai-chinois-v3';
const APP = ['./', 'manifest.webmanifest', 'icon.png'];
/** Ce qui doit être à jour dès qu'il y a du réseau. */
const NETWORK_FIRST = ['courses.json', 'version.json'];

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
  const request = event.request.mode === 'navigate' ? new Request('./') : event.request;
  return (await cache.match(request)) ?? download(request, cache);
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const isNetworkFirst =
    event.request.cache === 'reload' ||
    NETWORK_FIRST.some((name) => url.pathname.endsWith(`/${name}`));
  event.respondWith(isNetworkFirst ? fromNetworkFirst(event.request) : fromPhoneFirst(event));
});

/** Rappel envoyé par `supabase/functions/reminders`, sans contenu : le texte est ici. */
const REMINDERS = [
  'Cinq minutes de chinois ?',
  'Ta leçon t’attend. On s’y met ?',
  'Une petite séance, et c’est gagné.',
  'Quelques mots à revoir avec moi ?',
];

self.addEventListener('push', (event) => {
  const body = REMINDERS[Math.floor(Math.random() * REMINDERS.length)];
  event.waitUntil(
    self.registration.showNotification('C’est l’heure du chinois', {
      body,
      icon: 'icon.png',
      lang: 'fr',
      tag: 'rappel', // Un nouveau rappel remplace l'ancien.
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      return open ? open.focus() : self.clients.openWindow('./');
    })(),
  );
});
