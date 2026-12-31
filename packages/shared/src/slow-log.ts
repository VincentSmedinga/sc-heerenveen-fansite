/**
 * The lines the app writes about what was slow (#2986), so the log of the next stall says what
 * waited. `docs/acceptatieomgeving.md` says how to read them. A line never holds anything a
 * person typed: no value or text of a query, no error message and no address.
 */

/** Anything that takes longer than this gets a line. */
export const slowThresholdMs = 1000

const linesPerWindow = 30
const windowMs = 60_000

type Window = { lines: number; skipped: number; start: number; timer?: NodeJS.Timeout }

// On `globalThis`, so a process has one limit: the build puts this module into more than one
// bundle.
const shared = globalThis as { fansiteSlowLog?: Window }

/**
 * Writes one line to stderr, with the time in UTC and the number of the process. A process
 * writes at most 30 lines a minute, and then one line with the number it skipped. It never
 * throws: measuring may not break what it measures.
 */
export function writeSlowLog(message: string) {
  try {
    const now = Date.now()
    let window = shared.fansiteSlowLog

    if (window === undefined || now - window.start >= windowMs) {
      close(window)
      window = { lines: 0, skipped: 0, start: now }
      shared.fansiteSlowLog = window
    }

    if (window.lines < linesPerWindow) {
      window.lines += 1
      write(message)

      return
    }

    window.skipped += 1

    if (window.timer === undefined) {
      const full = window
      full.timer = setTimeout(() => close(full), full.start + windowMs - now)
      full.timer.unref()
    }
  } catch {
    // A line that can't be written is lost.
  }
}

/** Says how many lines a window skipped, once. */
function close(window: undefined | Window) {
  if (window === undefined) {
    return
  }

  clearTimeout(window.timer)

  if (window.skipped > 0) {
    const { skipped } = window
    window.skipped = 0
    write(`skipped ${skipped} lines`)
  }
}

function write(message: string) {
  try {
    process.stderr.write(`${new Date().toISOString()} [pid ${process.pid}] slow: ${message}\n`)
  } catch {
    // See writeSlowLog.
  }
}
