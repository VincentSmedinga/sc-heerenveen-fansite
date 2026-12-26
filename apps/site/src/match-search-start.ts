import type { SearchableMatch } from '@fansite/db/match-search'
import type { ShortMatchProps } from '@fansite/design-system'

import { isAtHome } from '@fansite/db/venue'
import { formatNumber } from '@fansite/design-system/number'
import { homeFirst } from '@fansite/design-system/score'

import { matchKey } from './all-time-players'
import { type MatchResult, resultOf } from './match-result'
import {
  byGoalDifference,
  cardLinkWords,
  dateLabel,
  dayOf,
  days,
  decidedPenaltyValues,
  europeValues,
  type Filters,
  findMatches,
  months,
  outcomeOf,
  searchHref,
} from './match-search'
import { shortMatchProps } from './short-match-props'

/**
 * What the search page shows before a visitor has chosen anything (#1151): nine questions with
 * a number, and the matches that were played on the date of today in earlier years. The
 * numbers are counted from the list of matches on each request, so they follow the data.
 */

/** The filters of no choice at all, which a question changes. */
export const nothing: Filters = {
  clubs: [],
  competitions: [],
  days: [],
  order: 'nieuwste',
  outcomes: [],
  page: 1,
  penalties: [],
  venues: [],
}

/** A question as the page shows it. A question without a match is left out. */
export type Question = { figure: string; href: string; note?: string; question: string }

/** The line under the number, or nothing when there is none. */
const noteOf = (note: string | undefined) => (note === undefined ? {} : { note })

/**
 * The score of a match, the home club first, as `11–1`. Both lines that use it name no club
 * before it, so an away match says "uit" before it (#2374).
 */
function scoreOf({ goalsAgainst, goalsFor, home, neutral }: SearchableMatch) {
  const score = homeFirst(home, goalsFor, goalsAgainst).join('–')

  return home || neutral ? score : `uit ${score}`
}

const wonCount = (found: readonly SearchableMatch[]) => found.filter((match) => outcomeOf(match) === 'gewonnen').length

/** The day and month in Europe/Amsterdam, whatever the time zone of the server is. */
export function amsterdamToday(now: Date): { day: number; month: number; year: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'Europe/Amsterdam',
    year: 'numeric',
  }).formatToParts(now)
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value)

  return { day: part('day'), month: part('month'), year: part('year') }
}

/**
 * The questions, in the order of the page. The list is fixed here; `found` and `all` give the
 * number and the line under it.
 */
export function questionsOf(all: readonly SearchableMatch[], firstSeason: string): Question[] {
  const ask = (filters: Partial<Filters>) => {
    const asked = { ...nothing, ...filters }

    return { asked, found: findMatches(all, asked, undefined) }
  }
  const questions: (Question | undefined)[] = []
  const add = (
    question: string,
    filters: Partial<Filters>,
    note: (found: readonly SearchableMatch[]) => string | undefined,
  ) => {
    const { asked, found } = ask(filters)

    questions.push(
      found.length === 0
        ? undefined
        : { figure: formatNumber(found.length), href: searchHref(asked), question, ...noteOf(note(found)) },
    )
  }

  add(
    'Elke uitzege in Europa',
    { competitions: [...europeValues], outcomes: ['gewonnen'], theirs: 0, venues: ['uit'] },
    () => 'en geen tegendoelpunt',
  )
  add('De derby tegen sc Cambuur', { club: 'sc-cambuur' }, (found) => `${formatNumber(wonCount(found))} keer gewonnen`)
  add('Tegen Ajax, PSV en Feyenoord', { clubs: ['ajax', 'psv', 'feyenoord'] }, () => `sinds ${firstSeason}`)
  add(
    'Vrijdagavond thuis',
    { days: ['vrijdag'], venues: ['thuis'] },
    (found) => `${formatNumber(wonCount(found))} keer gewonnen`,
  )
  add('Zeven doelpunten of meer', { minGoals: 7, order: 'doelsaldo' }, (found) => {
    const [best] = byGoalDifference(found)

    return best === undefined ? undefined : `met ${scoreOf(best)} tegen ${best.clubName} bovenaan`
  })
  add('Alle 0–0’s', { ours: 0, theirs: 0 }, () => undefined)
  add('Beslist met strafschoppen', { penalties: [...decidedPenaltyValues] }, () => 'na verlenging')
  // "The rarest day" is only said when it is true: no other day of the week has fewer matches.
  add('Op een maandag', { days: ['maandag'] }, (found) => {
    const counts = days.map((day) => all.filter((match) => dayOf(match) === day.value).length)

    return found.length === Math.min(...counts.filter((count) => count > 0)) ? 'de zeldzaamste dag' : undefined
  })

  const biggest = ask({ order: 'doelsaldo', outcomes: ['gewonnen'] })
  const best = byGoalDifference(biggest.found)[0]

  questions.push(
    best === undefined
      ? undefined
      : {
          figure: scoreOf(best),
          href: searchHref(biggest.asked),
          note: 'de lijst, op doelsaldo',
          question: 'Onze grootste zeges',
        },
  )

  return questions.filter((question) => question !== undefined)
}

const numberWords = [
  'nul',
  'één',
  'twee',
  'drie',
  'vier',
  'vijf',
  'zes',
  'zeven',
  'acht',
  'negen',
  'tien',
  'elf',
  'twaalf',
]

/** A number as a word up to twelve, and in digits above. */
const countWord = (count: number) => numberWords[count] ?? formatNumber(count)

/** `countWord` as a sentence starts with it. Dutch writes no accent on a capital: "Eén". */
const wordOf = (count: number) => {
  const word = countWord(count).replace(/^één$/u, 'eén')

  return `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`
}

/** The card with the matches of today's date in earlier years, or undefined without matches. */
export type OnThisDay = {
  intro: string
  matches: {
    competition: string
    id: number
    match: ShortMatchProps
    round: string
    season: string
    year: string
  }[]
  monthHref: string
  monthLabel: string
  title: string
}

/** The card with a link on each match that has a page, by `matchKey`. */
export const withReports = (card: OnThisDay, reportAddresses: ReadonlyMap<string, string>): OnThisDay => ({
  ...card,
  matches: card.matches.map((item) => {
    const href = reportAddresses.get(matchKey(item.season, item.competition, item.round))

    // The name of the link ends with the year, which tells two like results apart.
    return href === undefined ? item : { ...item, match: { ...item.match, href, linkContext: item.year } }
  }),
})

/** The matches of the day and month of `now` in Amsterdam in earlier years, newest first. */
export function onThisDayOf(all: readonly SearchableMatch[], now: Date): OnThisDay | undefined {
  const today = amsterdamToday(now)
  const date = { day: today.day, month: today.month }
  const found = findMatches(all, { ...nothing, date }, undefined)
    .filter((match) => Number(match.matchDate.slice(0, 4)) < today.year)
    .toSorted((first, second) => second.matchDate.localeCompare(first.matchDate))

  if (found.length === 0) {
    return undefined
  }

  const inMonth = findMatches(all, { ...nothing, date: { month: today.month } }, undefined).length
  const home = found.filter(isAtHome).length
  const neutral = found.filter((match) => match.neutral).length

  return {
    intro: [
      `${wordOf(found.length)} keer speelden we op ${dateLabel(date)}.`,
      venueSentence(home, found.length - home - neutral, neutral),
      outcomeSentence(found.map(resultOf)),
    ].join(' '),
    matches: found.map((match) => ({
      competition: match.competition,
      id: match.id,
      match: shortMatchProps(match),
      round: match.round,
      season: match.season,
      year: match.matchDate.slice(0, 4),
    })),
    monthHref: searchHref({ ...nothing, date: { month: today.month } }),
    monthLabel: cardLinkWords({ count: inMonth }, `in ${months[today.month - 1]}`),
    title: `Op deze dag: ${dateLabel(date)}`,
  }
}

/** How the matches of a day went for us, without an outcome that did not happen. */
function outcomeSentence(results: readonly MatchResult[]) {
  const total = results.length
  const parts = (
    [
      ['win', (count: string) => `wonnen er ${count}`, (all: string) => `wonnen ze ${all}`, 'wonnen'],
      [
        'draw',
        (count: string) => `speelden er ${count} gelijk`,
        (all: string) => `speelden ze ${all} gelijk`,
        'speelden gelijk',
      ],
      ['loss', (count: string) => `verloren er ${count}`, (all: string) => `verloren ze ${all}`, 'verloren'],
    ] as const
  ).flatMap(([result, some, every, once]) => {
    const count = results.filter((item) => item === result).length

    if (count === 0) return []
    if (count < total) return [some(countWord(count))]

    return [total === 1 ? once : every(total === 2 ? 'allebei' : `alle ${countWord(total)}`)]
  })
  const last = parts.at(-1) ?? ''

  return `We ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} en ${last}` : last}.`
}

/**
 * Where the matches of a day were played, as a sentence of its own. A match on neutral ground
 * is told apart (#1855): it was neither at home nor away.
 */
function venueSentence(home: number, away: number, neutral: number) {
  const total = home + away + neutral
  const places = [
    { count: home, where: 'thuis' },
    { count: away, where: 'uit' },
    { count: neutral, where: 'op neutraal terrein' },
  ].filter(({ count }) => count > 0)
  const [only] = places

  if (only === undefined) return ''

  if (total === 1) return `Dat was ${only.where}.`

  if (places.length === 1) {
    return total === 2 ? `Beide keren ${only.where}.` : `Alle ${countWord(total)} ${only.where}.`
  }

  const parts = places.map(
    ({ count, where }, index) => `${index === 0 ? wordOf(count) : countWord(count)} keer ${where}`,
  )

  return `${parts.slice(0, -1).join(', ')} en ${parts.at(-1)}.`
}
