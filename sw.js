/* TVL-OMR V1.18 PWA service worker: app-shell cache with safe offline fallback. */
'use strict';
const CACHE_NAME = 'tvl-omr-shell-v1.18';
const RUNTIME_CACHE = 'tvl-omr-runtime-v1.18';
const SHELL_FILES = [
  './', './index.html', './styles.css', './app.js', './scanner.worker.js',
  './manifest.webmanifest', './assets/tvl-omr-icon.svg',
  './assets/icon-192.png', './assets/icon-512.png',
  './assets/icon-maskable-512.png', './assets/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(SHELL_FILES.map(async path => {
      try {
        const url = new URL(path, self.registration.scope).href;
        const response = await fetch(url, { cache: 'reload' });
        if (response.ok) await cache.put(url, response);
      } catch (error) {
        // An individual asset failure must not prevent the app from installing.
        console.warn('TVL-OMR cache skipped:', path, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('tvl-omr-') && ![CACHE_NAME, RUNTIME_CACHE].includes(key)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Cache CDN libraries after first successful load so a previously opened app
  // can still start when the device temporarily has no connection.
  if (url.origin !== self.location.origin) {
    if (request.destination !== 'script' && request.destination !== 'style') return;
    event.respondWith((async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        return cached || Response.error();
      }
    })());
    return;
  }

  const isNavigation = request.mode === 'navigate';
  event.respondWith((async () => {
    const shell = await caches.open(CACHE_NAME);
    const runtime = await caches.open(RUNTIME_CACHE);
    if (isNavigation) {
      try {
        const response = await fetch(request);
        if (response && response.ok) await shell.put(new URL('./index.html', self.registration.scope).href, response.clone());
        return response;
      } catch (error) {
        return (await shell.match(new URL('./index.html', self.registration.scope).href)) || Response.error();
      }
    }
    const cached = await shell.match(request, { ignoreSearch: true }) || await runtime.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && url.origin === self.location.origin) await runtime.put(request, response.clone());
      return response;
    } catch (error) {
      return Response.error();
    }
  })());
});
