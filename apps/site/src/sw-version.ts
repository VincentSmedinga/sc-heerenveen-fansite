import { createHash } from 'node:crypto'

/** The line in public/sw.js that holds the name of its cache. */
const versionLine = /^const version = '(offline-[0-9a-f]{12})'$/m

/** The code of the worker with another name of its cache. */
export function replaceVersion(worker: string, version: string) {
  versionIn(worker)

  return worker.replace(versionLine, `const version = '${version}'`)
}

/** The name of the cache in the code of the worker. */
export function versionIn(worker: string) {
  const version = worker.match(versionLine)?.[1]

  if (version === undefined) {
    throw new Error("public/sw.js has no line `const version = 'offline-…'` with twelve hex digits.")
  }

  return version
}

/**
 * The name of the cache of the service worker for this content of offline.html: the page
 * changes, so the name does, and a visitor's browser keeps the new page (see public/sw.js).
 */
export function versionOf(offlinePage: string) {
  return `offline-${createHash('sha256').update(offlinePage).digest('hex').slice(0, 12)}`
}
