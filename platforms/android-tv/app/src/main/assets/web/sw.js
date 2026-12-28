/* Atelier Studio Pro — Offline-first Service Worker */
'use strict';

const CACHE_NAME = 'atelier-v2.3.0';
const MEDIA_CACHE_NAME = 'atelier-media-v1';

const STATIC_SHELL = [
  './',
  './index.html',
  './about.html',
  './install.html',
  './obtainium.json',
  './remote.html',
  './styles.css',
  './fonts/inter-cyrillic.woff2',
  './fonts/inter-latin.woff2',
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
          .filter((key) => key !== CACHE_NAME && key !== MEDIA_CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isSSEPath(pathname) {
  return pathname === '/api/events' || pathname.startsWith('/api/events/');
}

function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

function isMediaPath(pathname) {
  return pathname.startsWith('/media/');
}

async function networkFirstMedia(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok && request.method === 'GET') {
      const cache = await caches.open(MEDIA_CACHE_NAME);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok && response.type === 'basic') {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }

  if (request.mode === 'navigate') {
    const fallback = await cache.match('./index.html');
    if (fallback) return fallback;
  }

  return new Response('Offline', {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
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

  // Never intercept or cache Server-Sent Events streams or /api/* endpoints.
  if (
    isSSEPath(url.pathname) ||
    isApiPath(url.pathname) ||
    (request.headers.get('accept') || '').includes('text/event-stream')
  ) {
    return;
  }

  if (isMediaPath(url.pathname)) {
    event.respondWith(networkFirstMedia(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
