import type { KeyFigure } from '@fansite/design-system'

import { formatNumber } from '@fansite/design-system/number'

import type { PlayerPage } from './player-page'
import type { PlayerSeason } from './player-seasons'

/** The figures a player can have in the row, in the words of the page. */
type FigureId = 'assists' | 'cleanSheets' | 'concededPerMatch' | 'goals' | 'matches' | 'seasons'

/**
 * The figures of each line in the order the row shows them (#1083, #1099): the seasons and the
 * matches first. `none` has no line.
 */
const figuresByLine: Record<'none' | NonNullable<PlayerPage['line']>, readonly FigureId[]> = {
  aanvaller: ['seasons', 'matches', 'goals', 'assists'],
  doelman: ['seasons', 'matches', 'cleanSheets', 'concededPerMatch'],
  middenvelder: ['seasons', 'matches', 'goals', 'assists'],
  none: ['seasons', 'matches', 'goals', 'assists'],
  verdediger: ['seasons', 'matches', 'cleanSheets', 'goals'],
}

/** A noun in the singular or the plural. */
const noun = (count: number, one: string, many: string) => (count === 1 ? one : many)

/**
 * The row under the name of a player and the line under it. `shortLimits` says for each figure,
 * in the same order, what the share image says under it (#2902): that it misses seasons or
 * assists, or nothing.
 */
export type PlayerKeyFigures = { figures: KeyFigure[]; note: string; shortLimits: (string | undefined)[] }

/**
 * A figure of the row, with what limits its count, in words: `limit` for the line under the
 * row, `shortLimit` for the share image. `name` names it in the line.
 */
type Figure = KeyFigure & { limit: string | undefined; name: string; shortLimit?: string | undefined }

/**
 * The key figures of a player for the row under his name (#1083): three or four, by his line,
 * from the seasons of `loadPlayerSeasons`, with one line under them (#2434). A figure we have
 * of no season falls away, and so does a nought we don't know for sure (#2911): that of the
 * goals without every maker, that of another count without every line-up and result. Fewer
 * than two figures is no row and no line. The line names the years and then only what limits
 * the counts: a figure of every match and every season has no limit.
 */
export function playerKeyFigures(seasons: readonly PlayerSeason[], line: PlayerPage['line']): PlayerKeyFigures {
  // Whether a nought is a fact: every line-up and result, or every maker of a goal.
  const recordsKnown = !seasons.some((season) => season.recordsPartly)
  const scorersKnown = !seasons.some((season) => season.scorersPartly)
  const figures = (figuresByLine[line ?? 'none'] as readonly FigureId[]).flatMap((id): Figure[] => {
    switch (id) {
      case 'assists':
        return assistsFigure(seasons, recordsKnown)
      case 'cleanSheets':
        return counted(
          seasons,
          (season) => season.cleanSheets,
          recordsKnown,
          'keer de nul',
          'keer de nul',
          'keer de nul',
        )
      case 'concededPerMatch': {
        // The matches that the goals conceded belong to: only the seasons that have both.
        const both = seasons.filter((season) => season.conceded !== undefined && season.played !== undefined)
        const matches = sumOf(both, (season) => season.played)
        const conceded = sumOf(both, (season) => season.conceded)

        return matches === undefined || matches === 0 || conceded === undefined || (conceded === 0 && !recordsKnown)
          ? []
          : [
              {
                figure: formatNumber(conceded / matches, 2),
                // A soft hyphen: the long word may break in a narrow card.
                label: 'tegen\u00addoelpunten per wedstrijd',
                limit: limitOf(seasons, (season) => season.conceded),
                name: 'tegendoelpunten',
                shortLimit: missingOf(seasons, (season) => season.conceded),
              },
            ]
      }
      case 'goals':
        return counted(seasons, (season) => season.goals, scorersKnown, 'doelpunt', 'doelpunten', 'doelpunten')
      case 'matches':
        return counted(seasons, (season) => season.played, recordsKnown, 'wedstrijd', 'wedstrijden', 'wedstrijden')
      case 'seasons':
        return seasons.length === 0
          ? []
          : [
              {
                figure: formatNumber(seasons.length, 0),
                label: noun(seasons.length, 'seizoen', 'seizoenen'),
                limit: undefined,
                name: 'seizoenen',
              },
            ]
    }
  })

  return figures.length < 2
    ? { figures: [], note: '', shortLimits: [] }
    : {
        figures: figures.map(({ figure, label }) => ({ figure, label })),
        note: noteOf(seasons, figures, line),
        shortLimits: figures.map(({ shortLimit }) => shortLimit),
      }
}

/**
 * The assists we know, over all seasons (#2609). When we may miss one in a season, the line
 * says so, and then a nought is no figure.
 */
function assistsFigure(seasons: readonly PlayerSeason[], recordsKnown: boolean): Figure[] {
  const partly = seasons.some((season) => season.assistsPartly)
  const figures = counted(seasons, (season) => season.assists, recordsKnown && !partly, 'assist', 'assists', 'assists')

  return partly
    ? figures.map((figure) => ({ ...figure, limit: 'niet allemaal bekend', shortLimit: 'niet allemaal bekend' }))
    : figures
}

/**
 * A figure that is the sum over the seasons that have it, or nothing when none has it. A sum
 * of nought is a figure only when `noughtKnown`.
 */
function counted(
  seasons: readonly PlayerSeason[],
  pick: (season: PlayerSeason) => number | undefined,
  noughtKnown: boolean,
  one: string,
  many: string,
  name: string,
): Figure[] {
  const total = sumOf(seasons, pick)

  return total === undefined || (total === 0 && !noughtKnown)
    ? []
    : [
        {
          figure: formatNumber(total, 0),
          label: noun(total, one, many),
          limit: limitOf(seasons, pick),
          name,
          shortLimit: missingOf(seasons, pick),
        },
      ]
}

/** What limits a figure, in words, or nothing when it counts all matches of all seasons. */
function limitOf(seasons: readonly PlayerSeason[], pick: (season: PlayerSeason) => number | undefined) {
  const known = seasons.filter((season) => pick(season) !== undefined)

  if (known.length < seasons.length) {
    return `alleen in ${known.length} van de ${seasons.length} seizoenen`
  }
  if (known.some((season) => season.source === 'wikipedia')) {
    return 'uit de tabel van Wikipedia, niet alle competities'
  }

  return known.some((season) => season.source === 'some-lineups') ? 'uit de wedstrijden met een opstelling' : undefined
}

/** "in 2 van 6 seizoenen" when some seasons lack the figure. */
function missingOf(seasons: readonly PlayerSeason[], pick: (season: PlayerSeason) => number | undefined) {
  const known = seasons.filter((season) => pick(season) !== undefined).length

  return known < seasons.length ? `in ${known} van ${seasons.length} seizoenen` : undefined
}

/** Words as a list in Dutch: "a", "a en b", "a, b en c". */
const listText = (words: readonly string[]) =>
  words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} en ${words.at(-1)}`

const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

/**
 * The line under the figures: the years, then each limit once. A limit that holds for only
 * some of the counts names them. The seasons are no count of matches, so they stay out of it.
 * A limit in seasons names them always: under "3 seizoenen" a bare "alleen in 2 van de 3
 * seizoenen" would read as a limit of that figure.
 */
function noteOf(seasons: readonly PlayerSeason[], figures: readonly Figure[], line: PlayerPage['line']) {
  const counts = figures.filter((figure) => figure.name !== 'seizoenen')
  const limits = [...new Set(counts.flatMap(({ limit }) => (limit === undefined ? [] : [limit])))]
  const sentences = limits.map((limit) => {
    const limited = counts.filter((figure) => figure.limit === limit)

    return limited.length === counts.length && !limit.startsWith('alleen in')
      ? `${capital(limit)}.`
      : `${capital(listText(limited.map((figure) => figure.name)))} ${limit}.`
  })

  return [
    `${capital(periodText(seasons))}.`,
    ...sentences,
    ...(line === 'verdediger' && counts.some((figure) => figure.name === 'keer de nul')
      ? ['Keer de nul telt met hem in de basis.']
      : []),
  ].join(' ')
}

/**
 * The first and last year of the seasons, as "tussen 2002 en 2012", or "in 2004/05" for one
 * season.
 */
function periodText(seasons: readonly PlayerSeason[]) {
  const names = seasons.map((season) => season.season).sort()
  const first = names[0] ?? ''
  const last = names.at(-1) ?? ''

  return first === last ? `in ${first}` : `tussen ${first.slice(0, 4)} en ${(Number(last.slice(0, 4)) + 1).toString()}`
}

/** The sum of a figure over the seasons that have it, or `undefined` when none has it. */
function sumOf(seasons: readonly PlayerSeason[], pick: (season: PlayerSeason) => number | undefined) {
  const values = seasons.map(pick).filter((value) => value !== undefined)

  return values.length === 0 ? undefined : values.reduce((total, value) => total + value, 0)
}
