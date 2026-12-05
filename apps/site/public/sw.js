// The service worker of the site (#1928). It keeps one page, /offline.html, and shows it only
// when opening a page gets no answer at all, so a visitor without a connection sees a page of
// ours instead of the error of the browser. It keeps nothing else and passes every answer of
// the server on as it is, an error too, so the site never shows an old page. Every other
// request is left to the browser. src/ServiceWorker.tsx registers it; the README of the site
// says how to switch it off (src/sw-off.js). Keep it small: a faulty worker stays in visitors'
// browsers.

// The name of the cache. `pnpm --filter site error-pages` sets it from the content of
// offline.html, so a new page means a new cache, and src/sw.test.ts fails when it doesn't
// match.
const version = 'offline-9d6171d55a4f'
const offlinePage = '/offline.html'

// Keeps the page, fresh from the server and not from the cache of the browser. A new version
// takes over at once: it keeps no state, and the old one's cache goes when it activates.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.add(new Request(offlinePage, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  )
})

// Throws away the caches of other versions, and lets the browser start loading a page while
// the worker starts up (navigation preload), so opening a page doesn't wait for the worker.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.registration.navigationPreload?.enable()

      for (const name of await caches.keys()) {
        if (name !== version) {
          await caches.delete(name)
        }
      }
    })(),
  )
})

// Only opening a page. The answer of the preload is the request itself, so the page is asked
// for, and counted, once (see src/visits.ts).
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') {
    return
  }

  event.respondWith(
    (async () => {
      try {
        return (await event.preloadResponse) ?? (await fetch(event.request))
      } catch {
        return (await caches.match(offlinePage, { cacheName: version })) ?? Response.error()
      }
    })(),
  )
})
