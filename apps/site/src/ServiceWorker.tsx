'use client'

import { useEffect } from 'react'

/**
 * Registers the service worker `public/sw.js` for every visitor, once the page has loaded, and
 * shows nothing (#1928). The worker keeps one page for when there is no connection. Only a
 * build for the host registers it: under `next dev` a worker would get in the way of reloading
 * code. A browser without service workers, or one that refuses the worker, such as in some
 * private windows, goes on without it. To switch the worker off, take this out of the layout
 * and see the README of the site under _De service worker_.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) {
      return
    }

    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  }, [])

  return null
}
