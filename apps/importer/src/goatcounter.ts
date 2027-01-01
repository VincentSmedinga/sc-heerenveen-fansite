// Reads the visitors of one day from GoatCounter, for the daily report (#3029) and the page
// Site › Bezoek (#3066). Only our own
// server asks, with a key that may only read statistics.
import * as z from 'zod'

/** How long a call to GoatCounter may take, in milliseconds. */
const timeout = 10_000

/** The most paths GoatCounter gives in one answer. */
const mostPaths = 100

/** How many pages the report names. */
export const topPages = 3

/**
 * A path of the site as `/stats` passes it on. Anything else never gets into a mail, and
 * neither does an encoded `@`, which could be part of an address, or a path with `//` at the
 * start, which a browser reads as another domain.
 */
const publicPath = /^\/(?!\/)(?!.*%40)[\w./~%-]{0,199}$/i

const totalSchema = z.object({ total: z.int().nonnegative(), total_events: z.int().nonnegative() })

const hitsSchema = z.object({
  hits: z.array(z.object({ count: z.int().nonnegative(), event: z.boolean().optional(), path: z.string() })),
})

export type Visits = { pages: { count: number; path: string }[]; visitors: number }

/** Why the visitors could not be read: a text of our own, without the address or the key. */
export class GoatCounterError extends Error {}

async function ask<Schema extends z.ZodType>(
  { token, url }: { token: string; url: string },
  path: string,
  parameters: Record<string, string>,
  schema: Schema,
): Promise<z.infer<Schema>> {
  const address = new URL(path, url)

  address.search = new URLSearchParams(parameters).toString()

  let response: Response
  let body: unknown

  try {
    response = await fetch(address, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      // The key goes to the address in the settings and nowhere else.
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    })
    body = response.ok ? await response.json() : await response.body?.cancel()
  } catch {
    // The error may quote the address, so only say that there was no answer.
    throw new GoatCounterError('GoatCounter did not answer')
  }

  if (!response.ok) {
    throw new GoatCounterError(`GoatCounter answered ${response.status}`)
  }

  const read = schema.safeParse(body)

  if (!read.success) {
    throw new GoatCounterError('GoatCounter gave an answer we cannot read')
  }

  return read.data
}

/** GoatCounter counts by the hour and takes both ends, so `end` itself is left out. */
const range = (start: Date, end: Date) => ({
  end: new Date(end.getTime() - 1000).toISOString().replace('.000', ''),
  start: start.toISOString().replace('.000', ''),
})

/** The visitors from `start` up to `end`. */
export async function readVisitors(settings: { token: string; url: string }, start: Date, end: Date): Promise<number> {
  const total = await ask(settings, '/api/v0/stats/total', range(start, end), totalSchema)

  return total.total - total.total_events
}

/** The visitors from `start` up to `end`, and the `most` pages with the most of them. */
export async function readVisits(
  settings: { token: string; url: string },
  start: Date,
  end: Date,
  most = topPages,
): Promise<Visits> {
  const visitors = await readVisitors(settings, start, end)
  const { hits } = await ask(
    settings,
    '/api/v0/stats/hits',
    { ...range(start, end), limit: String(mostPaths) },
    hitsSchema,
  )

  return {
    pages: hits
      .filter((hit) => hit.event !== true && publicPath.test(hit.path))
      .map(({ count, path }) => ({ count, path }))
      .sort((one, other) => other.count - one.count)
      .slice(0, most),
    visitors,
  }
}
