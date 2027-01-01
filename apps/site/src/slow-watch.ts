import type { IncomingMessage, ServerResponse } from 'node:http'

import { slowThresholdMs, writeSlowLog } from '@fansite/shared/slow-log'
import { subscribe } from 'node:diagnostics_channel'

/**
 * The first parts of the paths of the site. A visitor can ask for any path, with anything in
 * it, so a line names a part only when it is in this list. A test keeps it in step with the
 * folders in `app` and the files in `public`.
 */
export const knownFirstParts = new Set([
  '_next',
  'apple-touch-icon.png',
  'beheer',
  'bronnen',
  'contact',
  'deelafbeelding',
  'fans',
  'favicon.ico',
  'gezondheid',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'icon.svg',
  'manifest.webmanifest',
  'meehelpen',
  'nieuws',
  'offline.html',
  'over-ons',
  'privacy',
  'redactie',
  'robots.txt',
  'share-image.png',
  'sitemap.xml',
  'spelers',
  'stats',
  'stats.js',
  'storing.html',
  'sw.js',
  'tegenstanders',
  'theme.js',
  'toegang',
  'toegankelijkheid',
  'updates',
  'wedstrijden',
])

/** How often the timer that sees the app fall behind goes off. */
const tickMs = 100

/** The first part of the path of a request, such as `/spelers`, or `other`. */
export function firstPartOf(url: string | undefined) {
  const part = /^\/([^/?#]*)/.exec(url ?? '')?.[1]

  if (part === undefined) {
    return 'other'
  }

  return part === '' ? '/' : knownFirstParts.has(part) ? `/${part}` : 'other'
}

/** Starts the measuring of delays and requests, once in a process, and says that it is on. */
export function startSlowWatch() {
  const shared = globalThis as { fansiteSlowWatch?: boolean }

  if (shared.fansiteSlowWatch) {
    return
  }

  shared.fansiteSlowWatch = true

  try {
    watchDelay()
    watchRequests()
    writeSlowLog(`measuring is on, lines for what takes more than ${slowThresholdMs} ms`)
  } catch {
    // The site runs without the measuring.
  }
}

/**
 * Says when the app itself fell behind: a timer that goes off late, with the processor time the
 * process used meanwhile. Much processor time means the app was computing; little means it
 * could not run at all.
 */
function watchDelay() {
  let last = performance.now()
  let used = process.cpuUsage()

  setInterval(() => {
    try {
      const now = performance.now()
      const late = now - last - tickMs
      const { system, user } = process.cpuUsage(used)

      if (late > slowThresholdMs) {
        writeSlowLog(`delay ${Math.round(late)} ms, ${Math.round((system + user) / 1000)} ms processor time`)
      }

      last = now
      used = process.cpuUsage()
    } catch {
      // Measuring may not stop the app.
    }
  }, tickMs).unref()
}

/**
 * Times every request of the HTTP server of this process, through the channel Node publishes
 * them on, so nothing sits between a request and Next.js. A line says how many requests ran at
 * once at most while this one did.
 */
function watchRequests() {
  const running = new Set<{ peak: number }>()
  let answered = false

  subscribe('http.server.request.start', (message) => {
    try {
      const { request, response } = message as { request: IncomingMessage; response: ServerResponse }
      const start = performance.now()
      const part = firstPartOf(request.url)
      const entry = { peak: 0 }

      running.add(entry)

      for (const each of running) {
        each.peak = Math.max(each.peak, running.size)
      }

      // Also when the visitor went away before the answer.
      response.once('close', () => {
        try {
          running.delete(entry)
          const duration = Math.round(performance.now() - start)

          if (!answered && response.writableFinished) {
            answered = true
            writeSlowLog(`first answered request ${duration} ms`)
          }

          if (duration > slowThresholdMs) {
            writeSlowLog(`request ${duration} ms, ${part}, ${entry.peak} requests at once`)
          }
        } catch {
          // Measuring may not break a request.
        }
      })
    } catch {
      // The same.
    }
  })
}
