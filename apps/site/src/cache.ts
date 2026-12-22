/**
 * Wraps a function that loads data, so it runs at most once per period. Calls within the period
 * share the result, also while it is still loading. A load that fails isn't kept, so the next
 * call tries again.
 *
 * The result lives in the memory of the server process. The period starts when the load starts,
 * so a result is never older than the period.
 *
 * The load may return a thenable that does its work each time it is awaited, as a Drizzle query
 * does. So the cache keeps a promise that has taken over the result, and never the thenable
 * itself.
 */
export function cacheFor<T>(milliseconds: number, load: () => PromiseLike<T>) {
  const get = cacheForKey(milliseconds, () => load())

  return () => get('')
}

/**
 * Like `cacheFor`, for a load that depends on a key, such as a page number: each key has its
 * own result and its own period. Without `max` the cache keeps an entry for every key it has
 * been asked for, so the caller must only ask for keys that it has checked: a visitor can make
 * up any address, and a key per address would fill the memory of the server.
 *
 * With `max` it keeps at most that many entries. When it is full, the expired ones go first and
 * then the one that was asked for longest ago. With `keep`, a result takes a place only after
 * it has loaded and `keep` says yes, so a key that leads to nothing never pushes another out.
 * Calls still share a load that is running.
 *
 * `clear` forgets everything, also a load that is still running: its result is not kept.
 */
export function cacheForKey<T>(
  milliseconds: number,
  load: (key: string) => PromiseLike<T>,
  { keep, max = Infinity }: { keep?: (result: T) => boolean; max?: number } = {},
) {
  type Entry = { result: Promise<T>; since: number }

  const entries = new Map<string, Entry>()
  // The loads that have not earned a place yet: only used with `keep`.
  const loading = new Map<string, Entry>()
  const expired = (entry: Entry, now: number) => now - entry.since >= milliseconds

  const store = (key: string, entry: Entry) => {
    entries.delete(key)
    if (entries.size >= max) {
      const now = Date.now()

      for (const [other, found] of entries) {
        if (expired(found, now)) {
          entries.delete(other)
        }
      }
      // A map keeps the order of insertion, and a key that is asked for moves to the end.
      for (const other of entries.keys()) {
        if (entries.size < max) {
          break
        }
        entries.delete(other)
      }
    }
    entries.set(key, entry)
  }

  const get = (key: string) => {
    const now = Date.now()
    let entry = entries.get(key) ?? loading.get(key)

    if (entry === undefined || expired(entry, now)) {
      const current = { result: Promise.resolve(load(key)), since: now }

      entry = current
      if (keep === undefined) {
        store(key, current)
        current.result.catch(() => {
          if (entries.get(key) === current) {
            entries.delete(key)
          }
        })
      } else {
        entries.delete(key)
        loading.set(key, current)
        current.result.then(
          (result) => {
            if (loading.get(key) === current) {
              loading.delete(key)
              if (keep(result)) {
                store(key, current)
              }
            }
          },
          () => {
            if (loading.get(key) === current) {
              loading.delete(key)
            }
          },
        )
      }
    } else if (max !== Infinity && entries.delete(key)) {
      entries.set(key, entry)
    }

    return entry.result
  }

  get.clear = () => {
    entries.clear()
    loading.clear()
  }

  return get
}
