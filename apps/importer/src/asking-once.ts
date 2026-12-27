import type { Fetcher, FetchOutcome } from './fetcher.ts'

/**
 * A fetcher that asks for each page once: a page that it has, it gives again. It is for the
 * run of one season, where the matches and the cards both read the page of the season of the
 * club (#2754). Only a page that came is kept, so a failure is asked again, and a request with
 * a previous version is always passed on.
 */
export function askingOnce(fetcher: Fetcher): Fetcher {
  const kept = new Map<string, FetchOutcome>()

  return {
    fetch: async (url, previous) => {
      const address = String(url)
      const before = previous === undefined ? kept.get(address) : undefined

      if (before !== undefined) {
        return before
      }

      const outcome = await fetcher.fetch(url, previous)

      if (previous === undefined && outcome.kind === 'fetched') {
        kept.set(address, outcome)
      }

      return outcome
    },
  }
}
