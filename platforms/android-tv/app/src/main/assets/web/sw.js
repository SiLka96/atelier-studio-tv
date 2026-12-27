/* Atelier Studio Pro — Offline-first Service Worker */
'use strict';

const CACHE_NAME = 'atelier-v2.1.3';

const STATIC_SHELL = [
  './',
  './index.html',
  './about.html',
  './install.html',
  './obtainium.json',
  './remote.html',
  './styles.css',
  './shared.js',
  './billing.js',
  './renderer.js',
  './qr.js',
  './i18n-tv.js',
  './tv.js',
  './remote.js',
  './icon.svg',
  './manifest.json',
  './privacy.html',
  './terms.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache each shell entry individually so an unavailable optional asset
      // never aborts service worker installation.
      await Promise.allSettled(
        STATIC_SHELL.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response && response.ok) {
              await cache.put(url, response);
            }
          } catch (_) {
            // Skip unreachable asset during install; it can populate on fetch.
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isSSEPath(pathname) {
  return pathname === '/api/events' || pathname.startsWith('/api/events/');
}

function isNetworkFirstPath(pathname) {
  return pathname.startsWith('/api/') || pathname.startsWith('/media/');
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok && request.method === 'GET') {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  // Only handle same-origin requests.
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache Server-Sent Events streams.
  if (
    isSSEPath(url.pathname) ||
    (request.headers.get('accept') || '').includes('text/event-stream')
  ) {
    return;
  }

  if (isNetworkFirstPath(url.pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});
