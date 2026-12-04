// Not in use. The version of public/sw.js that switches the service worker off (#1928): to stop
// the worker, copy this file over public/sw.js and take ServiceWorker out of the layout, as the
// README of the site says under _De service worker_. A browser that has the worker fetches
// sw.js again on its next visit and gets this one, which empties the caches of the site and
// unregisters itself. Leave it on the site for at least a year, so visitors who come back late
// lose the worker too. src/sw.test.ts checks what it does.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        await caches.delete(name)
      }

      await self.registration.unregister()
    })(),
  )
})
