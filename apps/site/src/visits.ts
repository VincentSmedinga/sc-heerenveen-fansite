import type { NextRequest } from 'next/server'

import { hasFreeConnection } from '@fansite/db/client'
import { createVisitCounter, type SkipReason, type Visit } from '@fansite/db/visits'
import { BlockList, isIP } from 'node:net'

import { getArticle } from './articles'
import { type BrowserFamily, browserKindOf } from './browser-kind'
import { getDatabase } from './database'
import { reasonOf } from './errors'
import { isClubSlug } from './opponents'
import { pages } from './pages'
import { seasonFromSlug } from './seasons'
import { originOf } from './visit-origins'

/**
 * The browser texts that are not visitors, in one place: crawlers and other bots, tools that
 * fetch a page, link previews, the checks of monitoring and of the hosting, and our own
 * importer (`scHeerenveenFansite/…`). A text that is empty is not counted either. Add a
 * pattern here when a bot shows up in the numbers.
 */
export const notVisitors =
  /bot|crawl|spider|slurp|scrape|headless|lighthouse|preview|monitor|uptime|directadmin|pingdom|statuscake|site24x7|facebookexternalhit|curl\/|wget|python|java\/|go-http-client|okhttp|libwww|node|axios|whatsapp|telegram|postman|litespeed|lsnode|cpanel|plesk|scheerenveenfansite/iu

/**
 * The pages that are counted: those in `pages.ts`, the page after the contact form and the
 * search, which is no page for a search engine but is for a visitor. The path has no query, so
 * what was searched for is not part of the count. An
 * article is counted by `articlePath`, and the page of a club by `clubPath`, once the database
 * says it exists. The admin, the pages of the accounts of supporters, the files,
 * `/_next` and the addresses for machines (feeds, robots.txt, sitemap.xml, the manifest) are
 * on no list, so they are not counted. A path that is on no list, such as one that doesn't
 * exist, is not counted either.
 */
const countedPaths: ReadonlySet<string> = new Set([
  ...pages.map(({ path }) => path),
  '/contact/verstuurd',
  '/nieuws/zoeken',
  '/spelers/zoeken',
  '/wedstrijden/zoeken',
])

const articlePath = /^\/redactie\/([^/]+)$/u

const clubPath = /^\/tegenstanders\/([^/]+)$/u

const seasonPath =
  /^(\/wedstrijden\/(?:seizoen|resultaten|doelpunten|rondom)|\/wedstrijden|\/spelers\/doelpunten|\/spelers\/speeltijd|\/spelers)\/([^/]+)$/u

/** The page of all players of a season, `/spelers/speeltijd/2025-26/alle-spelers` (#2309). */
const allPlayersSeasonPath = /^(\/spelers\/speeltijd)\/([^/]+)\/alle-spelers$/u

const matchPath = /^(\/wedstrijden)\/([^/]+)\/\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/u

/**
 * The path a visit is counted under. The page of a season, such as `/wedstrijden/2025-26` or
 * `/spelers/2025-26`, counts as a visit to `/wedstrijden` or `/spelers`: it is the same page
 * for another season, and a count per season would be a row for every address that has the
 * shape of one. The same holds for the theme pages of Wedstrijden:
 * `/wedstrijden/seizoen/2025-26`, `/wedstrijden/resultaten/2025-26`,
 * `/wedstrijden/doelpunten/2025-26` and `/wedstrijden/rondom/2025-26` count under their theme,
 * and so do `/spelers/doelpunten/2025-26` and `/spelers/speeltijd/2025-26`. The page of all
 * players of a season, `/spelers/speeltijd/2025-26/alle-spelers`, counts as a visit to
 * `/spelers/speeltijd/alle-spelers`. The page of a
 * match, `/wedstrijden/2025-26/2025-11-01-fc-twente`, counts as a visit to `/wedstrijden` for
 * the same reason.
 */
const countedPathOf = (path: string) => {
  const [, page, slug] = seasonPath.exec(path) ?? matchPath.exec(path) ?? []

  if (page !== undefined && seasonFromSlug(slug) !== undefined) {
    return page
  }

  const [, speeltijd, allPlayersSlug] = allPlayersSeasonPath.exec(path) ?? []

  return speeltijd !== undefined && seasonFromSlug(allPlayersSlug) !== undefined ? `${speeltijd}/alle-spelers` : path
}

/** What a visit needs to be counted. */
export type PageVisit = {
  /** The address of the visitor, when the host gave one that is an address. */
  address: string | undefined
  /** The slug of the article when the page is one; the database has to know it. */
  article: string | undefined
  /** The slug of the club when the page is the page of a club; the database has to know it. */
  club: string | undefined
  /** The kind of browser, system and device, from the browser text. */
  kind: BrowserFamily
  /** The path of the page, without a query. */
  path: string
  /** The path of a counted page, `/redactie/*`, `/tegenstanders/*` or the kind of origin. */
  source: string
  /** The browser text. */
  userAgent: string
}

/**
 * Where a visit comes from. The `Referer` of our own site gives the path of the page before,
 * but only when it is a page we count, with the pages of articles and of clubs as one group
 * each: a made-up `Referer` can then never make a new row. A page of our own site that we don't
 * count is `overig`. The `Referer` of another site gives only the kind of origin (see
 * `originOf`) and its address is dropped here. No `Referer` is `direct`.
 */
export function sourceOf(request: NextRequest): string {
  const referer = request.headers.get('referer')

  if (referer === null || referer.trim() === '') {
    return 'direct'
  }

  let url: URL

  try {
    url = new URL(referer)
  } catch {
    return 'overig'
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return 'overig'
  }

  const own = [request.headers.get('host'), request.nextUrl.host].filter((host) => host !== null)

  if (!own.includes(url.host)) {
    return originOf(url.hostname)
  }

  const path = countedPathOf(url.pathname)

  if (countedPaths.has(path)) {
    return path
  }

  if (articlePath.test(path)) {
    return '/redactie/*'
  }

  return clubPath.test(path) ? '/tegenstanders/*' : 'overig'
}

/**
 * The addresses that are no visitor: the computer itself and the networks inside a house or a
 * data centre. Next.js takes the address of the connection when the host sends no
 * `X-Forwarded-For`, and behind the host that is the host's own server, the same for everyone.
 */
const privateAddresses = new BlockList()

for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
] as const) {
  privateAddresses.addSubnet(network, prefix, 'ipv4')
}

for (const [network, prefix] of [
  ['::', 128],
  ['::1', 128],
  ['fc00::', 7],
  ['fe80::', 10],
] as const) {
  privateAddresses.addSubnet(network, prefix, 'ipv6')
}

/** What the proxy makes of a request for a page: a visit, or the reason it is not counted. */
export type PageRequest = { skipped: SkipReason } | { visit: PageVisit }

/**
 * Sorts a request for a page: a visit, or `skipped` with the first reason that fits, in the
 * order `bot`, `geen-taal`, `niet-volgen`, `vooruitladen`. Only a request that would have been
 * a page view is sorted: a GET that asks for HTML, for a path that is counted. Anything else is
 * undefined, and nothing of it is kept. A request without `Accept-Language` is not a browser
 * of a visitor: every ordinary browser sends it.
 */
export function requestOf(request: NextRequest): PageRequest | undefined {
  const { headers } = request
  const path = countedPathOf(request.nextUrl.pathname)
  const userAgent = headers.get('user-agent') ?? ''
  const article = articlePath.exec(path)?.[1]
  const club = clubPath.exec(path)?.[1]

  if (
    request.method !== 'GET' ||
    (!countedPaths.has(path) && article === undefined && club === undefined) ||
    !(headers.get('accept') ?? '').includes('text/html')
  ) {
    return undefined
  }

  if (userAgent === '' || notVisitors.test(userAgent)) {
    return { skipped: 'bot' }
  }

  if ((headers.get('accept-language') ?? '').trim() === '') {
    return { skipped: 'geen-taal' }
  }

  if (headers.get('dnt') === '1' || headers.get('sec-gpc') === '1') {
    return { skipped: 'niet-volgen' }
  }

  if (isPrefetch(headers)) {
    return { skipped: 'vooruitladen' }
  }

  return {
    visit: {
      address: addressOf(headers),
      article,
      club,
      kind: browserKindOf(userAgent),
      path,
      source: sourceOf(request),
      userAgent,
    },
  }
}

/**
 * What to count for a request, or undefined when it isn't a visit: a request that is not a
 * GET for a page of the site that asks for HTML, a prefetch, a bot, a check of the hosting, a
 * request without `Accept-Language`, or a visitor who asked not to be counted (`DNT: 1` or
 * `Sec-GPC: 1`). Every link of the site loads a whole page, so a page view is a request for
 * HTML. The switches that change the page in the browser (`SwitchLinks`) use the router of
 * Next.js: Next.js hides the headers of its own navigation without a page load from the
 * proxy, and those requests accept any type, so a click on a switch is no visit.
 */
export function visitOf(request: NextRequest): PageVisit | undefined {
  const result = requestOf(request)

  return result !== undefined && 'visit' in result ? result.visit : undefined
}

/**
 * The address of the visitor from `X-Forwarded-For`. The host puts the visitor at the end of
 * it: whatever a visitor sends himself comes before. It is undefined when the host sends none,
 * or one that isn't a public address, and then the visitor is not counted, only the view. An
 * IPv4 address in IPv6 form (`::ffff:203.0.113.7`) is the IPv4 address, so one visitor is one
 * address.
 */
function addressOf(headers: Headers) {
  const address = headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
  const family = address === undefined ? 0 : isIP(address)

  if (address === undefined || family === 0 || privateAddresses.check(address, family === 6 ? 'ipv6' : 'ipv4')) {
    return undefined
  }

  return address.replace(/^::ffff:(?=\d+\.)/iu, '')
}

/**
 * Whether the browser loads the page ahead of time, for a visitor who may not open it
 * (`Sec-Purpose` and `Purpose` are what Chrome, Safari and Firefox send, `X-Moz` is older).
 * Next.js hides its own headers for this from the proxy; the site has no `next/link`, so the
 * router asks for no page ahead of time (see the test).
 */
function isPrefetch(headers: Headers) {
  return (
    /prefetch|prerender/iu.test(`${headers.get('purpose') ?? ''} ${headers.get('sec-purpose') ?? ''}`) ||
    headers.get('x-moz') === 'prefetch'
  )
}

/** How long a visit may take before the counter gives up on it (the pool gives up sooner). */
const maxMilliseconds = 5000

/** How often the number of skipped visits goes in the log of the app. */
const skippedLogMilliseconds = 60_000

let counting = false
let skippedNoConnection = 0
let skippedBusy = 0
let skippedTimer: ReturnType<typeof setTimeout> | undefined
let lastLogAt = 0
let counter: ReturnType<typeof createVisitCounter> | undefined

/**
 * Counts the visit in the background, when the request is one. The page doesn't wait for it,
 * and a failure only reaches the log, without the address or the browser text.
 *
 * Pages come first (#2365): the host allows few connections to the database, so the counter
 * takes one visit at a time and never queues. A visit that finds another being counted, or no
 * free connection, or someone waiting for one, is skipped and not counted later. The number
 * skipped goes in the log once a minute. The check for a free connection is made once, before
 * the visit; its queries then run one after the other, so the counter never has more than one
 * query waiting for a connection. `record` and `recordSkipped` are the counter, and
 * `hasConnection` asks the pool; only tests give them.
 */
export function countVisit(
  request: NextRequest,
  waitUntil: (promise: Promise<unknown>) => void = () => undefined,
  record: (visit: Visit) => Promise<void> = (visit) => {
    counter ??= createVisitCounter(getDatabase().db)

    return counter.record(visit)
  },
  recordSkipped: (skipped: { now: Date; reason: SkipReason }) => Promise<void> = (skipped) => {
    counter ??= createVisitCounter(getDatabase().db)

    return counter.recordSkipped(skipped)
  },
  hasConnection: () => boolean = poolHasFreeConnection,
) {
  let started = false

  try {
    const result = requestOf(request)

    if (result === undefined) {
      return
    }

    if (counting) {
      skipVisit('busy')

      return
    }

    if (!hasConnection()) {
      skipVisit('no-connection')

      return
    }

    const visit = 'visit' in result ? result.visit : undefined
    const article = visit?.article ?? articlePath.exec(countedPathOf(request.nextUrl.pathname))?.[1]
    const club = visit?.club ?? clubPath.exec(countedPathOf(request.nextUrl.pathname))?.[1]

    counting = true
    started = true

    const counted = (async () => {
      // An article that doesn't exist, a draft and an article for later give "niet gevonden".
      if (article !== undefined && (await getArticle(article)) === undefined) {
        return
      }

      // A club that does not exist gives "niet gevonden", so the made-up address is no page.
      if (club !== undefined && !(await isClubSlug(club))) {
        return
      }

      // A skipped request is only a number for its reason: nothing of the request is kept.
      await (visit === undefined
        ? recordSkipped({ now: new Date(), reason: (result as { skipped: SkipReason }).skipped })
        : record({ ...visit, now: new Date() }))
    })()
    let timer: ReturnType<typeof setTimeout> | undefined

    waitUntil(
      Promise.race([
        counted,
        new Promise<void>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`the database did not answer within ${maxMilliseconds} ms`)),
            maxMilliseconds,
          )
        }),
      ])
        .catch(logFailure)
        .finally(() => {
          clearTimeout(timer)
          counting = false
        }),
    )
  } catch (error) {
    // Only this call may free the counter, and only if it took it.
    counting &&= !started
    logFailure(error)
  }
}

/** Logs a failure, at most once a minute: a database that is down fails every visit. */
function logFailure(error: unknown) {
  if (Date.now() - lastLogAt > 60_000) {
    lastLogAt = Date.now()
    console.error(`Could not count a visit, so the page was not counted: ${reasonOf(error)}`)
  }
}

/**
 * Whether the pool of the site has a connection free. Without a usable environment there is no
 * pool, and the counting fails later with the reason, which goes in the log.
 */
function poolHasFreeConnection() {
  try {
    return hasFreeConnection(getDatabase().pool)
  } catch {
    return true
  }
}

/**
 * Remembers a visit that was not counted, because no connection was free or because the
 * counter was busy with another visit, and logs both numbers a minute after the first one, so
 * a busy minute is one line.
 */
function skipVisit(why: 'busy' | 'no-connection') {
  skippedNoConnection += why === 'no-connection' ? 1 : 0
  skippedBusy += why === 'busy' ? 1 : 0
  skippedTimer ??= setTimeout(() => {
    console.error(
      `Skipped ${skippedNoConnection + skippedBusy} visits in the last minute: ` +
        `${skippedNoConnection} with no database connection free, ` +
        `${skippedBusy} while another visit was being counted.`,
    )
    skippedNoConnection = 0
    skippedBusy = 0
    skippedTimer = undefined
  }, skippedLogMilliseconds)
  skippedTimer.unref()
}
