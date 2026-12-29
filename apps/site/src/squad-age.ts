import { formatNumber } from '@fansite/design-system/number'

import { type PersonSeason, squadPersonsOf, type SquadSources } from './season-squad'

/**
 * The card Leeftijd van de selectie on Selecties of Spelers: per season the average age of the
 * players of the squad, once per person, on 1 September of the first year of the season. These
 * are the players that the card Selectie counts (`squadPersonsOf`,
 * #1954): without the players we know only from a match record, unless the records are the best
 * source of the season or the editors marked the squad as complete. Only a player whose full
 * birth date we know counts: one with only a year or a month has no age to the day. The average
 * is over every player of the squad, also those who left during the season. The birth dates
 * stay on the server: the card shows averages only.
 */

/** The levels at which the list of players is probably the whole squad. */
const completeLevels: readonly string[] = ['bijna', 'compleet']

/** What the card shows: the seasons, from the first, and the players without a birth date. */
export type SquadAge = {
  /** The players the card counts in a squad, each once, whose full birth date we don't know. */
  missing: number
  /** The players the card counts in a squad, each once. */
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

/** The scale of the line: the ages at the ground and the top, and the ones with a number. */
export type AgeScale = { max: number; min: number; ticks: number[] }

/**
 * The age on 1 September of the first year of `season`, such as `1990/91`, of a player born on
 * `birthDate` (`YYYY-MM-DD`): the days since the birth divided by 365,2425.
 */
export function ageOnFirstSeptember(birthDate: string, season: string): number {
  return (dayNumber(`${season.slice(0, 4)}-09-01`) - dayNumber(birthDate)) / daysPerYear
}

/**
 * How many squads of the card Leeftijd van de selectie are probably not complete, as a sentence
 * for the card Meeste seizoenen in de selectie. Nothing when every squad is complete.
 */
export function incompleteSquadsSentence(seasons: readonly Pick<SquadAgeSeason, 'incomplete'>[]) {
  const incomplete = seasons.filter((season) => season.incomplete).length

  if (incomplete === 0) return undefined

  const which =
    seasons.length === 1
      ? 'het seizoen'
      : `${formatNumber(incomplete)} van de ${formatNumber(seasons.length)} seizoenen`

  return `Van ${which} is de selectie waarschijnlijk niet compleet.`
}

/**
 * The seasons of the card, from the first with a squad to the last. `rows` gives the seasons of
 * each person in a squad with the source of the row (`getPersonSeasonSources`), `births` the
 * full birth date of a person (`getPersonBirthDates`, only those known to the day), and
 * `completeness` the completeness of each squad (`getSquadCompleteness`), which decides with
 * the sources who counts: a season without a level, or with `deels`, `weinig` or `onbekend`, is
 * probably not complete.
 */
export function squadAgeOf(
  rows: readonly PersonSeason[],
  births: ReadonlyMap<number, string>,
  completeness: ReadonlyMap<string, SquadSources>,
): SquadAge {
  const persons = new Set<number>()

  const seasons = [...squadPersonsOf(rows, completeness)]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([season, squad]) => {
      const level = completeness.get(season)?.level
      const ages = squad.flatMap((person) => {
        const born = births.get(person)

        persons.add(person)

        return born === undefined ? [] : [ageOnFirstSeptember(born, season)]
      })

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

  const missing = [...persons].filter((person) => !births.has(person)).length

  return { missing, players: persons.size, seasons }
}

/** The most steps between the numbers at the side of the chart. */
const mostSteps = 6

/**
 * The scale of the chart for these averages, at least one: it starts at the whole year under
 * the lowest, not at 0, so the line shows how the age moves. It ends on a number, at the whole
 * year above the highest or higher. Each year has a number, or every second or third where
 * they would not fit, and the first and the last always do.
 */
export function ageScaleOf(averages: readonly number[]): AgeScale {
  const min = Math.ceil(Math.min(...averages)) - 1
  const top = Math.floor(Math.max(...averages)) + 1
  const step = Math.ceil((top - min) / mostSteps)
  const steps = Math.ceil((top - min) / step)

  return { max: min + steps * step, min, ticks: Array.from({ length: steps + 1 }, (_, index) => min + index * step) }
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
