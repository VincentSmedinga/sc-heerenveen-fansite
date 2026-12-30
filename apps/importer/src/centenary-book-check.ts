// The part of the check report (`import:old-site --report`, #880) about the files of the
// centenary book: for each season of a file, the matches and the goals of each player,
// counted from the file, next to the table on the page of the season on Wikipedia
// (`read-statistics.ts`). It counts from the file and not from the database, so a report that
// stays `bezig` counts too. The report on the host is public, so it says how many players
// differ, and names them only with `--book-details`. It writes nothing.
import type { CentenaryBookSeason } from './centenary-book-file.ts'
import type { CrossTableSeason, FetchedCrossTable } from './old-site-cross-tables.ts'

import { scoredByUs, startersOf } from './centenary-book-file.ts'
import { wikipediaOrigin } from './import-matches.ts'
import { looseNameKey } from './old-site-record.ts'
import { readSeasonStatistics, statisticsPageTitle } from './read-statistics.ts'

/** What the report says about one season of the book. */
export type CentenaryBookCheck = {
  /** One line for each player whose numbers differ, in Dutch, in the order of the names. */
  lines: string[]
  /** How many players the file and the page have together. */
  players: number
  season: string
  title: string
  /** Why the table could not be read, in Dutch, or null when it was read. */
  unreadable: null | string
  /** The address of the page for a reader, on the Dutch Wikipedia. */
  url: string
}

/**
 * The numbers of one player: the matches he played (in the line-up or as a substitute) and his
 * goals.
 */
type Numbers = { appearances: null | number; goals: null | number }

/**
 * Compares each season of the book with the table of its page on Wikipedia, in the order of
 * `pages`. A player who is on one side only counts as 0 on the other.
 */
export function compareCentenaryBook(
  seasons: readonly CentenaryBookSeason[],
  pages: readonly FetchedCrossTable[],
): CentenaryBookCheck[] {
  return pages.flatMap((page) => {
    const season = seasons.find((one) => one.season === page.season)

    if (season === undefined) {
      return []
    }

    const one: CentenaryBookCheck = {
      lines: [],
      players: 0,
      season: page.season,
      title: page.title,
      unreadable: null,
      url: `${wikipediaOrigin}/wiki/${encodeURI(page.title.replaceAll(' ', '_'))}`,
    }

    if (page.kind === 'none') {
      return [{ ...one, unreadable: page.reason }]
    }

    const read = readSeasonStatistics(page.text)

    if (read.kind !== 'read') {
      return [
        {
          ...one,
          unreadable:
            read.kind === 'none'
              ? 'de pagina heeft geen tabel met wedstrijden en doelpunten'
              : `de tabel is anders dan we kennen (${read.message})`,
        },
      ]
    }

    const book = countCentenaryBookSeason(season)
    const wikipedia = new Map(read.players.map((player) => [looseNameKey(player.name), player]))
    const keys = [...new Set([...book.keys(), ...wikipedia.keys()])]
    const nameOf = (key: string) => book.get(key)?.name ?? wikipedia.get(key)?.name ?? key
    const zero = { appearances: 0, goals: 0 }

    for (const key of keys.toSorted((a, b) => nameOf(a).localeCompare(nameOf(b), 'nl'))) {
      const ours = book.get(key) ?? zero
      const theirs = wikipedia.get(key) ?? zero

      if (ours.appearances !== theirs.appearances || ours.goals !== theirs.goals) {
        one.lines.push(
          `${nameOf(key)}: ${describe(ours)} in het bestand, ${describe(theirs)} op Wikipedia${wikipedia.has(key) ? '' : ' (niet in de tabel)'}${book.has(key) ? '' : ' (niet in het bestand)'}.`,
        )
      }
    }

    return [{ ...one, players: keys.length }]
  })
}

/**
 * Counts the matches and the goals of each player of ours in a season of the book. An own goal
 * doesn't count as a goal of the player, as on Wikipedia.
 */
export function countCentenaryBookSeason(season: CentenaryBookSeason): Map<string, Numbers & { name: string }> {
  const counts = new Map<string, { appearances: number; goals: number; name: string }>()
  const of = (name: string) => {
    const key = looseNameKey(name)
    const found = counts.get(key) ?? { appearances: 0, goals: 0, name }

    counts.set(key, found)

    return found
  }

  for (const match of season.matches) {
    for (const name of new Set([...startersOf(match), ...match.substitutions.map((one) => one.in)])) {
      of(name).appearances += 1
    }
    for (const goal of match.goals) {
      if (scoredByUs(goal) && !goal.ownGoal) {
        of(goal.player).goals += 1
      }
    }
  }

  return counts
}

/**
 * The report as Markdown, a section to put after the rest of the check report: the number of
 * players that differ, and each of them with `details`.
 */
export function formatCentenaryBookCheck(
  checks: readonly CentenaryBookCheck[],
  { details = false }: { details?: boolean } = {},
): string {
  if (checks.length === 0) {
    return ''
  }

  const lines = [
    '',
    '## Het jubileumboek naast de tabel van Wikipedia',
    '',
    `Voor elk seizoen met een bestand van het jubileumboek staat hier ${details ? 'bij welke' : 'bij hoeveel'} spelers het aantal wedstrijden of doelpunten in het bestand anders is dan in de tabel op de pagina van het seizoen.`,
    'Een wedstrijd telt mee als de speler in de basis stond of inviel.',
    'De import verandert hier niets aan.',
  ]

  for (const check of checks) {
    lines.push('', `### ${check.season}`, '', `Bron: [${check.title}](${check.url}) op Wikipedia.`, '')

    if (check.unreadable !== null) {
      lines.push(`De tabel is niet te lezen: ${check.unreadable}.`)
    } else if (check.lines.length === 0) {
      lines.push(`Geen verschillen bij de ${check.players} spelers.`)
    } else if (!details) {
      lines.push(`Verschillen bij ${check.lines.length} van de ${check.players} spelers.`)
    } else {
      lines.push(...check.lines.map((line) => `- ${line}`))
    }
  }

  return `${lines.join('\n')}\n`
}

/**
 * The pages to ask Wikipedia for: the page of each season of the book. The competition is that
 * of the first league match of the season, or else of the first match; the page has all
 * competitions.
 */
export function statisticsSeasonsOf(seasons: readonly CentenaryBookSeason[]): CrossTableSeason[] {
  return seasons.flatMap((season) => {
    const first = season.matches.find((match) => match.round === null) ?? season.matches[0]

    return first === undefined
      ? []
      : [{ competition: first.competition, season: season.season, title: statisticsPageTitle(season.season) }]
  })
}

/** The numbers of a player in words: `33 wedstrijden en 4 doelpunten`. */
function describe({ appearances, goals }: Numbers): string {
  const count = (value: null | number, one: string, more: string) =>
    value === null ? `onbekend aantal ${more}` : `${value} ${value === 1 ? one : more}`

  return `${count(appearances, 'wedstrijd', 'wedstrijden')} en ${count(goals, 'doelpunt', 'doelpunten')}`
}
