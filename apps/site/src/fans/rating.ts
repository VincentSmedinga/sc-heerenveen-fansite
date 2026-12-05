import type { PlayerPosition } from '@fansite/db/schema'

import { gradeLimits } from '@fansite/db/schema'

import type { PredictionMatch } from '#src/fans/prediction'

import { kickoffText } from '#src/fans/prediction'

// The game Uitblinker (issue 1470): the names of the form, the checks of the grades, and the
// words of the page. Which match can be rated, who is in the list and the write that keeps the
// window are in `@fansite/db/rating-window`; the page and the action only call these.

export {
  findOwnCoachRating,
  findOwnRatings,
  findRatingWindow,
  ratingMinimumMinutes,
  saveRatings,
} from '@fansite/db/rating-window'
export type { RatingCoach, RatingMatch, RatingPlayer, RatingWindow } from '@fansite/db/rating-window'

/** The address of the page of the game. */
export const ratingPath = '/fans/uitblinker'

/** The name of the button that saves the form: its value is the number of the match. */
export const ratingMatchField = 'wedstrijd'

/** The name of the form field of one player: the number of the appearance in the report. */
export const gradeField = (appearanceId: number) => `cijfer-${appearanceId}`

/** The name of the form field of the half point of a player (issue 1956): its value is `1`. */
export const halfField = (appearanceId: number) => `half-${appearanceId}`

/** The `id` of the rating scale of a player, which the summary of the errors links to. */
export const scaleId = (appearanceId: number) => `cijfer-${appearanceId}`

/**
 * The name of the form field of the head coach, and the `id` of his rating scale (issue 1478).
 * It has no number of an appearance, so it can't be taken for a player.
 */
export const coachField = 'cijfer-trainer'

/** The name of the form field of the half point of the head coach (issue 1956). */
export const coachHalfField = 'half-trainer'

/** The name of the group of the head coach: "Cijfer voor trainer Robin Veldman". */
export const coachLabel = (name: string) => `Cijfer voor trainer ${name}`

/** The line under the name of the head coach. */
export const coachLine = 'Trainer'

/** The row of the head coach in the table of the grades: "Robin Veldman (trainer)". */
export const coachRow = (name: string) => `${name} (trainer)`

/**
 * What a supporter chose for one player or the coach: the whole grade as the form sent it, and
 * whether "+½" was on (issue 1956). Either can be there without the other after an error.
 */
export type ChosenGrade = { grade?: string; half: boolean }

/** An error of one player or the coach: the text at the scale and the text in the summary. */
export type RatingError = { field: string; summary: string }

/** What the form shows after a submit: the grades, the errors, and what came of it. */
export type RatingState = {
  /** The error of the head coach when he has no grade. */
  coachError?: RatingError
  /** The grade of the head coach as it was chosen. */
  coachValue?: ChosenGrade
  /** The error of each player without a grade, by the number of the appearance. */
  errors: Record<number, RatingError>
  failure?: 'closed' | 'late'
  /** The grades as they were chosen, by the number of the appearance. */
  values: Record<number, ChosenGrade>
}

export const emptyRatingState: RatingState = { errors: {}, values: {} }

/** The words of a form that was submitted after the window had closed. */
export const closedMessage = 'Het venster is dicht. Je cijfers zijn niet opgeslagen.'

/** The words for an account that was made after the match began. */
export const lateMessage = 'Je account is gemaakt nadat deze wedstrijd begon. Je doet mee vanaf de volgende wedstrijd.'

/** What the page shows when the report of the match is not finished. */
export const waitingText =
  'Het verslag van deze wedstrijd is nog niet af. Zodra de redactie weet wie hoe lang speelde, kun je hier cijfers geven.'

/** The words of the error of a player without a grade, at the scale and in the summary. */
export const errorMessage = (name: string): RatingError => ({
  field: `Geef ${name} een cijfer.`,
  summary: `Geef ${name} een cijfer.`,
})

/** The words of the error of a player with "+½" and no whole grade (issue 1956). */
export const halfAloneMessage = (name: string): RatingError => ({
  field: `Kies ook een heel cijfer voor ${name}. Alleen +½ is geen cijfer.`,
  summary: `Kies ook een heel cijfer voor ${name}.`,
})

/** A grade as the supporter chose it, for the form: 7.5 is the whole grade 7 with "+½". */
export const chosenOf = (grade: number): ChosenGrade => ({
  grade: String(Math.floor(grade)),
  half: grade % 1 !== 0,
})

/** A grade of the supporter as they chose it, with the sign ½ (issue 1956): "7" or "7½". */
export const ownGradeText = (grade: number) => `${Math.floor(grade)}${grade % 1 === 0 ? '' : '½'}`

/** The heading of the summary of the errors: "Nog 2 cijfers". */
export const summaryTitle = (missing: number) => `Nog ${missing} ${missing === 1 ? 'cijfer' : 'cijfers'}`

/** What stays true after an error, under the summary. */
export const keptText = 'Je andere cijfers staan nog ingevuld.'

/** The counter next to the button: "Nog 9 van 15 te gaan". */
export const counterText = (left: number, total: number) => `Nog ${left} van ${total} te gaan`

/** The text of the Tag of an open form: "Open tot do 20.00". */
export const deadlineTag = (closesAt: Date, now = new Date()) => `Open tot ${kickoffText(closesAt, now)}`

const positionWords: Record<PlayerPosition, string> = {
  aanvaller: 'Aanvaller',
  doelman: 'Keeper',
  middenvelder: 'Middenvelder',
  verdediger: 'Verdediger',
}

/** The line under a player's name: "Keeper · 90 min", with "doelpunt" or "assist" after it. */
export function playerLine(player: {
  assist: boolean
  goal: boolean
  minutes: number
  position: null | PlayerPosition
}) {
  return [
    ...(player.position === null ? [] : [positionWords[player.position]]),
    `${player.minutes} min`,
    ...(player.goal ? ['doelpunt'] : []),
    ...(player.assist ? ['assist'] : []),
  ].join(' · ')
}

const timeZone = 'Europe/Amsterdam'
const closingDay = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone, weekday: 'long' })
const closingTime = new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', hourCycle: 'h23', minute: '2-digit', timeZone })

/** The moment the window closes, in a sentence: "donderdag 26 november, 20.00 uur". */
export const closingText = (closesAt: Date) =>
  `${closingDay.format(closesAt)}, ${closingTime.format(closesAt).replace(':', '.')} uur`

/** The day of the next match in a sentence: "zaterdag 28 november". */
export const nextDayText = (match: Pick<PredictionMatch, 'kickoffAt' | 'matchDate'>) =>
  closingDay.format(match.kickoffAt ?? new Date(`${match.matchDate}T12:00:00Z`))

/** The two fields of one player or the coach in a form: the whole grade and the half. */
export type GradeEntry = { grade: unknown; half: unknown }

/** What reading the form gives: the grades, or an error for each player who has none. */
export type ParsedRatings =
  | {
      coachError?: never
      coachGrade?: number
      coachValue?: ChosenGrade
      errors?: never
      grades: Map<number, number>
      values: Record<number, ChosenGrade>
    }
  | {
      coachError?: RatingError
      coachGrade?: never
      coachValue?: ChosenGrade
      errors: Record<number, RatingError>
      grades?: never
      values: Record<number, ChosenGrade>
    }

/** A whole grade: one digit from 3 to 9, the whole grades from `gradeLimits`. */
const wholePattern = new RegExp(`^[${gradeLimits.minGrade}-${Math.floor(gradeLimits.maxGrade)}]$`)

/**
 * Reads the two fields of one player or the coach: the whole grade, one digit from 3 to 9, and
 * the half, which is `1` or not there (issue 1956). It gives the grade, what was chosen to show
 * again, or an error: "+½" without a whole grade is one, and so is any other value.
 */
function parseGrade(entry: GradeEntry | undefined, name: string) {
  const text = typeof entry?.grade === 'string' ? entry.grade.trim() : ''
  const half = entry?.half ?? null
  const whole = wholePattern.test(text)
  const chosen: ChosenGrade = { ...(whole ? { grade: text } : {}), half: half === '1' }

  if (half !== null && half !== '1') {
    return { chosen, error: errorMessage(name) }
  }

  if (!whole) {
    return { chosen, error: chosen.half ? halfAloneMessage(name) : errorMessage(name) }
  }

  return { chosen, grade: Number(text) + (chosen.half ? 0.5 : 0) }
}

const isEmpty = (chosen: ChosenGrade) => chosen.grade === undefined && !chosen.half

/**
 * Reads the grades of the form for the players of the list, and for the head coach when the
 * match has one (`coach`). Each one is a whole grade from 3 to 9, with or without a half, so
 * 3 to 9.5 (issue 1956): a player or coach without one, or with anything else, is a gap, and
 * what was chosen is kept. Nothing is stored while there is a gap.
 */
export function parseRatings(
  entries: ReadonlyMap<number, GradeEntry>,
  players: readonly { appearanceId: number; name: string }[],
  coach?: GradeEntry & { name: string },
): ParsedRatings {
  const values: Record<number, ChosenGrade> = {}
  const errors: Record<number, RatingError> = {}
  const grades = new Map<number, number>()

  for (const player of players) {
    const parsed = parseGrade(entries.get(player.appearanceId), player.name)

    if (!isEmpty(parsed.chosen)) {
      values[player.appearanceId] = parsed.chosen
    }

    if (parsed.grade === undefined) {
      errors[player.appearanceId] = parsed.error
    } else {
      grades.set(player.appearanceId, parsed.grade)
    }
  }

  const coachParsed = coach === undefined ? undefined : parseGrade(coach, coach.name)
  const coachValue = coachParsed === undefined || isEmpty(coachParsed.chosen) ? {} : { coachValue: coachParsed.chosen }

  if (coachParsed !== undefined && coachParsed.grade === undefined) {
    return { coachError: coachParsed.error, errors, values, ...coachValue }
  }

  return Object.keys(errors).length > 0
    ? { errors, values, ...coachValue }
    : { grades, values, ...coachValue, ...(coachParsed === undefined ? {} : { coachGrade: coachParsed.grade }) }
}
