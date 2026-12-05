import type { CompletenessLevel } from '@fansite/db/squad-completeness'

import { formatNumber } from '@fansite/design-system/number'

import { completeLevels } from './players-more'

/**
 * The card Leeftijd van de selectie on Historie of Spelers: per season the average age of the
 * players with a row in the squad, once per person, on 1 September of the first year of the
 * season. Only a player whose full birth date we know counts: one with only a year or a month
 * has no age to the day. The average is over every player of the squad, also those who left
 * during the season. The birth dates stay on the server: the card shows averages only.
 */

/** What the card shows: the seasons, from the first, and the players without a birth date. */
export type SquadAge = {
  /** The players of a squad, each once, whose full birth date we don't know. */
  missing: number
  /** The players with a row in a squad, each once. */
  players: number
  seasons: SquadAgeSeason[]
}

/** One season of the card. */
export type SquadAgeSeason = {
  /**
   * The average age on 1 September, in years on one decimal, or undefined with fewer than
   * `fewestBirthDates` players with a full birth date. It is rounded here, before the line, the
   * tooltip and the table get it, so the page never holds an age to the day. Rounding is not
   * enough on its own: of a season with one known birth date, an age on one decimal gives the
   * month of birth away, and with the year of birth on the page of the player almost the date.
   */
  average: number | undefined
  /** Whether the squad is probably not complete: its stretch of the line is dotted. */
  incomplete: boolean
  /** The players of the squad whose full birth date we know. */
  known: number
  /** The players of the squad, each once. */
  players: number
  /** `1990/91`. */
  season: string
}

/** The fewest known birth dates that give a squad an age, so no age points to one player. */
export const fewestBirthDates = 3

/** The days of an average year, so an age in days becomes years. */
const daysPerYear = 365.2425

/** A date `YYYY-MM-DD` as a number of days, so a difference is a number of days. */
const dayNumber = (date: string) => {
  const [year = 0, month = 1, day = 1] = date.slice(0, 10).split('-').map(Number)

  return Date.UTC(year, month - 1, day) / 86_400_000
}

/**
 * The age on 1 September of the first year of `season`, such as `1990/91`, of a player born on
 * `birthDate` (`YYYY-MM-DD`): the days since the birth divided by 365,2425.
 */
export function ageOnFirstSeptember(birthDate: string, season: string): number {
  return (dayNumber(`${season.slice(0, 4)}-09-01`) - dayNumber(birthDate)) / daysPerYear
}

/**
 * The seasons of the card, from the first with a squad to the last. `seasonsOfPerson` gives the
 * seasons of each person in a squad (`getPersonSeasons`), `births` the full birth date of a
 * person (`getPersonBirthDates`, only those known to the day), and `levels` the level of the
 * completeness of each squad (`getSquadLevels`): a season without a level, or with `deels`,
 * `weinig` or `onbekend`, is probably not complete.
 */
export function squadAgeOf(
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>,
  births: ReadonlyMap<number, string>,
  levels: ReadonlyMap<string, CompletenessLevel>,
): SquadAge {
  const squads = new Map<string, (string | undefined)[]>()
  let players = 0
  let missing = 0

  for (const [person, list] of seasonsOfPerson) {
    const own = new Set(list)

    if (own.size === 0) {
      continue
    }

    const born = births.get(person)

    players += 1
    missing += born === undefined ? 1 : 0

    for (const season of own) {
      squads.set(season, [...(squads.get(season) ?? []), born])
    }
  }

  const seasons = [...squads.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([season, squad]) => {
      const level = levels.get(season)
      const ages = squad.flatMap((born) => (born === undefined ? [] : [ageOnFirstSeptember(born, season)]))

      return {
        average:
          ages.length < fewestBirthDates
            ? undefined
            : Math.round((ages.reduce((sum, age) => sum + age, 0) / ages.length) * 10) / 10,
        incomplete: level === undefined || !completeLevels.includes(level),
        known: ages.length,
        players: squad.length,
        season,
      }
    })

  return { missing, players, seasons }
}

/** An age as the card writes it, on one decimal: `24,3`. */
export const ageText = (age: number) => formatNumber(age, 1)

/**
 * The sentence above the chart, with the numbers of the story: "De gemiddelde leeftijd op
 * 1 september, per seizoen. 24,3 jaar in 1990/91, 21,7 in 2014/15."
 */
export function squadAgeSentenceOf(story: readonly SquadAgeSeason[]): string {
  const [first, lowest] = story
  const lead = 'De gemiddelde leeftijd op 1 september, per seizoen.'

  if (first?.average === undefined) {
    return lead
  }

  const firstPart = `${ageText(first.average)} jaar in ${first.season}`

  return lowest?.average === undefined
    ? `${lead} ${firstPart}.`
    : `${lead} ${firstPart}, ${ageText(lowest.average)} in ${lowest.season}.`
}

/**
 * The two seasons that tell the story: the first with an age, and the one with the lowest age
 * among the seasons whose squad is probably complete, the earliest of a tie. A squad that is
 * probably not complete doesn't tell it. The second is left out when it is the first, or is no
 * younger than the first.
 */
export function squadAgeStoryOf(seasons: readonly SquadAgeSeason[]): SquadAgeSeason[] {
  const first = seasons.find(({ average }) => average !== undefined)

  if (first?.average === undefined) {
    return []
  }

  const lowest = seasons
    .filter(({ average, incomplete }) => !incomplete && average !== undefined)
    .reduce<SquadAgeSeason | undefined>(
      (best, season) => (best?.average === undefined || (season.average ?? Infinity) < best.average ? season : best),
      undefined,
    )

  return lowest?.average === undefined || lowest === first || lowest.average >= first.average
    ? [first]
    : [first, lowest]
}
