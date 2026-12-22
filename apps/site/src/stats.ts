/*
 * The counting of page views (#2371). The browser sends one view to our own `/stats`, and this
 * module passes it on to GoatCounter, with the IP address and the name of the browser. It keeps
 * nothing: no database, no queue and no second try. Only the limits below keep the addresses of
 * the last minute in memory. See docs/beslissingen/redactie.md.
 */
import { BlockList, isIP } from 'node:net'
import * as z from 'zod'

import { isOwnOrigin } from './contact-message'
import { statsSettings } from './env'
import { createLimit } from './rate-limit'
import { isUncountedPath } from './stats-paths'

/** The most bytes a view may be. */
export const bodyLimit = 4096

/** The limits: views a minute for one address and for all together, and calls at once. */
export const limits = { atOnce: 10, perAddress: 60, together: 600 }

/** How long a call to GoatCounter may take. */
export const goatCounterTimeout = 3000

const minute = 60_000

const viewSchema = z.strictObject({
  path: z
    .string()
    .max(200)
    .regex(/^\/[\w./~%-]*$/)
    .refine((path) => !isUncountedPath(path)),
  referrer: z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(500)]),
  title: z.string().max(200),
  width: z.int().min(100).max(10_000),
})

// Addresses that are not on the public internet, so they are never a visitor's.
const notPublic = new BlockList()

for (const [address, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3],
] as const) {
  notPublic.addSubnet(address, prefix, 'ipv4')
}

for (const [address, prefix] of [
  ['::', 127],
  ['2001:db8::', 32],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  notPublic.addSubnet(address, prefix, 'ipv6')
}

/**
 * The address of the visitor: the last one in `X-Forwarded-For`, which the host adds, and only
 * when it is a public address. An IPv4 address written as IPv6 is checked as IPv4.
 */
export function visitorAddress(forwarded: null | string) {
  const address = forwarded?.split(',').at(-1)?.trim() ?? ''
  const version = isIP(address)

  return version === 0 || notPublic.check(address, version === 4 ? 'ipv4' : 'ipv6') ? undefined : address
}

/** The first language of `Accept-Language`, such as `nl-NL`. */
function firstLanguage(header: null | string) {
  const language = header?.split(',')[0]?.split(';')[0]?.trim() ?? ''

  return /^[a-z]{1,8}(-[a-z0-9]{1,8})*$/i.test(language) ? language : undefined
}

/** The body as text, or nothing when it is larger than the limit. */
async function readBody(request: Request) {
  const chunks: Uint8Array[] = []
  let size = 0

  // This runs on the server, on Node, so what browsers support doesn't matter here.
  // eslint-disable-next-line baseline-js/use-baseline -- reads in chunks, to stop at the limit
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength

    if (size > bodyLimit) {
      return undefined
    }

    chunks.push(chunk)
  }

  return Buffer.concat(chunks).toString('utf8')
}

function viewOf(body: string) {
  try {
    return viewSchema.safeParse(JSON.parse(body)).data
  } catch {
    return undefined
  }
}

const answer = (status = 204) => new Response(null, { status })

/** The handler of `POST /stats`, with its own limits. */
export function createStatsHandler() {
  const together = createLimit({ max: limits.together, perMilliseconds: minute })
  const addresses = new Map<string, { last: number; limit: ReturnType<typeof createLimit> }>()
  // One line a minute about failures is enough to see that something is wrong.
  const log = createLimit({ max: 1, perMilliseconds: minute })
  let calls = 0
  let swept = 0

  function fits(address: string, now: number) {
    if (now - swept >= minute) {
      swept = now

      for (const [key, { last }] of addresses) {
        if (now - last >= minute) {
          addresses.delete(key)
        }
      }
    }

    const entry = addresses.get(address) ?? {
      last: now,
      limit: createLimit({ max: limits.perAddress, perMilliseconds: minute }),
    }
    entry.last = now
    addresses.set(address, entry)

    return calls < limits.atOnce && entry.limit.take(now) && together.take(now)
  }

  function failed(reason: string) {
    if (log.take()) {
      console.error(`Could not count a page view: ${reason}.`)
    }
  }

  async function send({ token, url }: { token: string; url: string }, hit: object) {
    calls += 1

    try {
      const response = await fetch(new URL('/api/v0/count', url), {
        body: JSON.stringify({ hits: [hit] }),
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        method: 'POST',
        // The key goes to the address in the settings and nowhere else.
        redirect: 'error',
        signal: AbortSignal.timeout(goatCounterTimeout),
      })
      await response.body?.cancel()

      if (!response.ok) {
        // GoatCounter answers 404, not 401, to a request without a valid key.
        const settings = [401, 403, 404].includes(response.status)
        failed(
          `GoatCounter answered ${response.status}${settings ? ', check GOATCOUNTER_URL and GOATCOUNTER_TOKEN' : ''}`,
        )
      }
    } catch {
      // The error may quote the address, so only say that there was no answer.
      failed('GoatCounter did not answer')
    } finally {
      calls -= 1
    }
  }

  return async function handle(request: Request) {
    const settings = statsSettings()

    if (settings === undefined) {
      return answer()
    }

    const { headers } = request
    const site = headers.get('sec-fetch-site')

    if (
      !isOwnOrigin(headers.get('origin'), headers.get('x-forwarded-host') ?? headers.get('host')) ||
      (site !== null && site !== 'same-origin')
    ) {
      return answer(403)
    }

    if (headers.get('dnt') === '1' || headers.get('sec-gpc') === '1') {
      return answer()
    }

    const body = await readBody(request)

    if (body === undefined) {
      return answer(413)
    }

    const view = viewOf(body)

    if (view === undefined) {
      return answer(400)
    }

    const ip = visitorAddress(headers.get('x-forwarded-for'))
    const userAgent = headers.get('user-agent')

    if (ip === undefined || userAgent === null || userAgent === '' || !fits(ip, Date.now())) {
      return answer()
    }

    // Not awaited: the browser gets its answer at once, whatever GoatCounter does.
    void send(settings, {
      ip,
      language: firstLanguage(headers.get('accept-language')),
      path: view.path,
      ref: view.referrer,
      size: [view.width],
      // The title of a search page holds what was typed, so it goes no further. The script
      // leaves it out already.
      title: view.path.endsWith('/zoeken') ? '' : view.title,
      user_agent: userAgent,
    })

    return answer()
  }
}
