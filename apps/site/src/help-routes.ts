/*
 * Which addresses of the site are a page that a visitor can say something about (#2537): the
 * pages of Wedstrijden, Spelers and Tegenstanders, where our own content is (#2546). It
 * reads only the shape of the address; whether the season, match, player or club of it
 * exists is for help-page.ts. This module needs no server, so the line above the footer
 * uses it in the browser too.
 */

import { pages } from './pages'

/** Where the form Help mee is. */
export const helpPath = '/meehelpen'

/** The page an address belongs to, with the parts of it that name something. */
export type HelpRoute =
  | { kind: 'club'; slug: string }
  | { kind: 'club-scorers'; slug: string }
  | { kind: 'club-scores'; slug: string }
  | { kind: 'match'; match: string; season: string }
  | { kind: 'match-stories'; match: string; season: string }
  | { kind: 'player'; slug: string }
  | { kind: 'player-list'; list: 'assists' | 'cards' | 'cleanSheets' | 'goals' | 'ratings'; slug: string }
  | { kind: 'player-stories'; slug: string }
  | { kind: 'season'; season: string }
  | { kind: 'static' }

const longestPath = 200

// Only slashes and words of small letters, digits and hyphens: no query, no `//`, no
// backslash, nothing encoded and no line break.
const pathShape = /^(?:\/|(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)+)$/

/** The path of a value from an address or a form, or undefined for anything else. */
export function parsePagePath(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= longestPath && pathShape.test(value) ? value : undefined
}

// The sections with the line. The other pages, such as the homepage, Nieuws, Redactie and the
// pages of the footer, have none.
const sections = ['/wedstrijden', '/spelers', '/tegenstanders']

const staticPaths = new Set<string>([
  ...pages
    .map(({ path }) => path as string)
    .filter((path) => sections.some((section) => path === section || path.startsWith(`${section}/`))),
  '/spelers/zoeken',
  '/wedstrijden/zoeken',
])

const season = String.raw`(\d{4}-\d{2})`
const match = String.raw`(\d{4}-\d{2}-\d{2}-[a-z0-9-]+)`
const name = String.raw`([a-z0-9-]+)`

const seasonPages = [
  new RegExp(String.raw`^/(?:wedstrijden|spelers)/${season}$`),
  new RegExp(String.raw`^/wedstrijden/(?:verloop|doelpunten|rondom|resultaten)/${season}$`),
  new RegExp(String.raw`^/wedstrijden/(?:beker|europa)/${season}$`),
  new RegExp(String.raw`^/spelers/(?:doelpunten|speeltijd)/${season}$`),
  new RegExp(String.raw`^/spelers/speeltijd/${season}/alle-spelers$`),
]

const clubLists = { doelpuntenmakers: 'club-scorers', uitslagen: 'club-scores' } as const

const lists = {
  assists: 'assists',
  cijfers: 'ratings',
  'de-nul': 'cleanSheets',
  doelpunten: 'goals',
  kaarten: 'cards',
} as const

/** The page of an address, or undefined when it is none that a visitor can write about. */
export function helpRouteOf(path: string): HelpRoute | undefined {
  if (parsePagePath(path) === undefined) {
    return undefined
  }
  if (staticPaths.has(path)) {
    return { kind: 'static' }
  }

  for (const pattern of seasonPages) {
    const found = pattern.exec(path)

    if (found?.[1] !== undefined) {
      return { kind: 'season', season: found[1] }
    }
  }

  const ofMatch = new RegExp(String.raw`^/wedstrijden/${season}/${match}(/tribune)?$`).exec(path)

  if (ofMatch?.[1] !== undefined && ofMatch[2] !== undefined) {
    return {
      kind: ofMatch[3] === undefined ? 'match' : 'match-stories',
      match: ofMatch[2],
      season: ofMatch[1],
    }
  }

  const ofPlayer = new RegExp(
    String.raw`^/spelers/${name}(?:/(assists|cijfers|de-nul|doelpunten|kaarten|tribune))?$`,
  ).exec(path)

  if (ofPlayer?.[1] !== undefined && !new RegExp(`^${season}$`).test(ofPlayer[1])) {
    const [, slug, part] = ofPlayer

    // A theme page of Spelers, such as /spelers/doelpunten, is in the static pages above, and
    // its sub-pages are no player.
    if (staticPaths.has(`/spelers/${slug}`)) {
      return undefined
    }
    if (part === undefined) {
      return { kind: 'player', slug }
    }

    return part === 'tribune'
      ? { kind: 'player-stories', slug }
      : { kind: 'player-list', list: lists[part as keyof typeof lists], slug }
  }

  const ofClub = new RegExp(String.raw`^/tegenstanders/${name}(?:/(doelpuntenmakers|uitslagen))?$`).exec(path)

  if (ofClub?.[1] === undefined) {
    return undefined
  }

  const [, slug, part] = ofClub

  return { kind: part === undefined ? 'club' : clubLists[part as keyof typeof clubLists], slug }
}
