/**
 * React's `cache` keeps a value for one request only in a server render, and does nothing in a
 * test. A test that needs one request, such as for the line about a part that failed, mocks
 * `cache` of react with `requestCache` and renders inside `oneRequest`.
 */
let kept: Map<unknown, Map<string, unknown>> | undefined

/** Runs as one request of the server: what `cache` keeps lasts until `run` is done. */
export async function oneRequest<T>(run: () => Promise<T>) {
  kept = new Map()

  try {
    return await run()
  } finally {
    kept = undefined
  }
}

export function requestCache<A extends unknown[], R>(load: (...args: A) => R) {
  return (...args: A): R => {
    if (kept === undefined) {
      return load(...args)
    }

    const byArguments = kept.get(load) ?? new Map<string, unknown>()
    const key = JSON.stringify(args)

    kept.set(load, byArguments)

    if (!byArguments.has(key)) {
      byArguments.set(key, load(...args))
    }

    return byArguments.get(key) as R
  }
}

/** The line of a page of which a part could not be read, as its HTML has it (#2449). */
export const failedPartLine =
  '<p>Een deel van deze pagina kunnen we nu even niet laten zien. Dat ligt aan ons, niet aan jou. <a href="">Probeer het opnieuw</a></p>'
