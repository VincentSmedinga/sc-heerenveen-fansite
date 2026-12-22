import { cacheForKey } from './cache'

// The readings of the page of a player that stay in the memory of the server (#2367). They get
// only a person or an address, never a cookie or a header, so nothing in them is for one
// visitor. An action of Beheer that changes what the page shows forgets them.

/** How long a reading of the page of a player is kept, as long as the lists of this season. */
export const playerCacheMilliseconds = 5 * 60 * 1000

/** The most players each reading keeps. */
export const playerCacheLimit = 100

// On `globalThis`, so an action also reaches the caches of a second copy of a module, which the
// bundler may make for another route.
const shared = globalThis as { fansitePlayerCaches?: Set<() => void> }
const forgetters = (shared.fansitePlayerCaches ??= new Set())

/** Forgets every kept reading of the pages of players, in this process. */
export function forgetPlayerPages() {
  for (const forget of forgetters) {
    forget()
  }
}

/**
 * Runs a write of Beheer and then forgets the kept readings, also when it fails: a write that
 * fails halfway may have saved a part.
 */
export async function forgettingPlayerPages<T>(write: () => PromiseLike<T>): Promise<T> {
  try {
    return await write()
  } finally {
    forgetPlayerPages()
  }
}

/** Lets another kept reading that a write of Beheer changes be forgotten with the rest. */
export function forgetWithPlayerPages(forget: () => void) {
  forgetters.add(forget)
}

/** A reading per player, kept for `playerCacheMilliseconds`, at most `playerCacheLimit`. */
export function playerCache<T>(load: (key: string) => Promise<T>, keep?: (result: T) => boolean) {
  const get = cacheForKey(playerCacheMilliseconds, load, {
    max: playerCacheLimit,
    ...(keep === undefined ? {} : { keep }),
  })

  forgetters.add(get.clear)

  return get
}
