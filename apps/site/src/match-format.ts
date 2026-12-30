/*
 * How the site writes a match to visitors: the kick-off or the day in Dutch time, and the
 * weekend while the kick-off is not known. The database holds the kick-off in UTC and the
 * day as a Dutch calendar day.
 */

import type { PublicMatch, PublicStandingsRow, PublicWikipediaPage } from '@fansite/db/queries'
import type { DatePrecision } from '@fansite/db/schema'

import { homeFirst } from '@fansite/design-system/score'
import { formatTime } from '@fansite/shared/time'

const timeZone = 'Europe/Amsterdam'

const yearFormat = new Intl.DateTimeFormat('nl-NL', { timeZone, year: 'numeric' })

const dayFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', timeZone, weekday: 'short' })

const dayWithYearFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'short',
  timeZone,
  weekday: 'short',
  year: 'numeric',
})

const longDayFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone, year: 'numeric' })

/** Two days, "12-14 februari 2027" or "30 januari-1 februari 2027". The year is optional. */
const range = /^(\d{1,2})(?: (\p{L}+))?\s*[-–]\s*(\d{1,2}) (\p{L}+)(?: \d{4})?$/u

/**
 * "12, 13 of 14 januari 2027": the days a match may be played on, in one month, with `of` or
 * `en` before the last (#1979). The year is optional.
 */
const dayList = /^((?:\d{1,2}, )*\d{1,2} (?:of|en) (\d{1,2}) \p{L}+)(?: \d{4})?$/u

/** "13 februari 2027": one day, the year is optional. */
const singleDay = /^(\d{1,2}) (\p{L}+)(?: \d{4})?$/u

/**
 * What the link to a Wikipedia page says: the league table, the programme, the cup or the
 * play-offs of the season, such as "Eredivisie 2026/27". The play-offs are for the Europa
 * League before 2020/21 and for the Conference League from then on. A page with the matches of
 * 1992/93 or 2007/08 to 2009/10 (`matches`) is named by its own title, because it can hold
 * more than one competition, or by a name of `matchesPageNames` when the title is English or
 * long, as that of the nacompetitie of 1992/93: the text of a link is Dutch. The page of a
 * table is that of the Eerste divisie when its title starts with it, as in 1991/92 and
 * 1992/93, and of the Eredivisie otherwise. A page that is not on the Dutch Wikipedia says
 * which Wikipedia it is on: "(Engelse Wikipedia)".
 */
export function creditName(
  { kind, language, title }: Pick<PublicWikipediaPage, 'kind' | 'language' | 'title'>,
  season: string,
) {
  const name = {
    cup: `KNVB Beker ${season}`,
    'europa-league': `Europa League ${season}`,
    matches: (Object.hasOwn(matchesPageNames, title) ? matchesPageNames[title] : undefined) ?? title,
    playoffs: `Play-offs ${Number(season.slice(0, 4)) < 2020 ? 'Europa' : 'Conference'} League ${season}`,
    programme: `Programma Eredivisie ${season}`,
    standings: `${title.startsWith('Eerste divisie') ? 'Eerste divisie' : 'Eredivisie'} ${season}`,
  }[kind]

  return language === 'nl' ? name : `${name} (${language === 'en' ? 'Engelse Wikipedia' : `${language}.wikipedia.org`})`
}

/**
 * The moment the importer last read a page as a visitor reads it, in Dutch time: "25 oktober
 * 2026 om 14:05".
 */
export function formatReadAt(moment: Date) {
  return `${longDayFormat.format(moment)} om ${formatTime(moment)}`
}

/**
 * The day a table holds for, such as "18 oktober 2026". It is a calendar day, not a moment, so
 * no time zone shifts it.
 */
export function formatTableDay(day: PublicStandingsRow['validOn']) {
  return longDayFormat.format(noonOf(day))
}

/**
 * What the link to a page with matches says when its title does not say it in Dutch or too
 * long, by the title of the page.
 */
const matchesPageNames: Readonly<Record<string, string>> = {
  '2007–08 UEFA Cup first round': 'UEFA Cup 2007/08, eerste ronde',
  '2008–09 UEFA Cup first round': 'UEFA Cup 2008/09, eerste ronde',
  '2008–09 UEFA Cup group stage': 'UEFA Cup 2008/09, groepsfase',
  '2009–10 SC Heerenveen season': 'sc Heerenveen in het seizoen 2009/10',
  'Eerste divisie 1992/93 (nacompetitie)/Wedstrijden': 'Nacompetitie 1992/93',
}

const shortDayFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', timeZone, year: 'numeric' })

const shortMonthFormat = new Intl.DateTimeFormat('nl-NL', { month: 'short', timeZone, year: 'numeric' })

/** When a line in an own list (of stadiums, of names) starts: a season, a day or neither. */
export type ListStart = { startDay: null | string; startSeason: null | string }

/** A calendar day in a short form, such as "7 okt 2007". */
export const formatShortDay = (day: string) => shortDayFormat.format(noonOf(day))

/** How a match was decided after ninety minutes, as far as the match says. */
export type AfterNinety = {
  extraTime: boolean
  home: boolean
  opponent: string
  penaltiesAgainst: null | number
  penaltiesFor: null | number
}

/**
 * What the description of a match says about extra time and the shoot-out (issue 2926).
 * `after` goes behind the score (", na verlenging"), and `shootOut` is a sentence of its own,
 * "FC Twente won de strafschoppen met 4–5.", the home club first. Each is empty when there was
 * none.
 */
export function afterNinetyText(match: AfterNinety) {
  const { extraTime, home, opponent, penaltiesAgainst, penaltiesFor } = match
  const after = extraTime ? ', na verlenging' : ''

  if (penaltiesFor === null || penaltiesAgainst === null) {
    return { after, shootOut: '' }
  }

  return { after, shootOut: `${shootOutText(home, opponent, penaltiesFor, penaltiesAgainst)}.` }
}

/**
 * A date of the staff the way its precision allows: "14 mrt 2026" for a day, "mrt 2026" for a
 * month and "2026" for a year. It never writes a day it does not know.
 */
export function formatStaffDate({ date, precision }: { date: string; precision: DatePrecision }) {
  if (precision === 'year') {
    return date.slice(0, 4)
  }

  return (precision === 'month' ? shortMonthFormat : shortDayFormat).format(noonOf(date))
}

/**
 * The last day a match without a kick-off can be played, as a calendar day such as
 * `2027-02-14`. `matchDate` is the first day, so for a weekend ("12-14 februari 2027") it is
 * the last day of the range, also when the range runs into the next month. For a list of days
 * ("12, 13 of 14 januari 2027") it is the last day of the list. A single day, or a text the
 * function does not know, gives `matchDate` itself.
 */
export function lastDayOf(dateText: null | string, matchDate: string) {
  const list = dateText === null ? null : dayList.exec(dateText)

  if (list !== null) {
    return `${matchDate.slice(0, 8)}${(list[2] ?? '').padStart(2, '0')}`
  }

  const days = dateText === null ? null : range.exec(dateText)

  if (days === null) {
    return matchDate
  }

  const [year = 0, month = 1, first = 1] = matchDate.split('-').map(Number)
  const last = Number(days[3])
  const monthLength = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const extra = last >= first ? last - first : monthLength - first + last

  return new Date(Date.UTC(year, month - 1, first + extra)).toISOString().slice(0, 10)
}

/**
 * The line above the result of a match, in two parts, so a page can put the day in a `time`
 * element: the day, and what follows it, " · Eredivisie, speelronde 16". The day is written as
 * `matchMoment` does it for the head of a page, and the round begins with a small letter. A
 * match that is not played (`played` is false) has its kick-off at the end, when we know it.
 */
export function matchMeta(
  match: Pick<PublicMatch, 'competition' | 'dateText' | 'kickoffAt' | 'matchDate' | 'round' | 'status'>,
  now: Date,
  played: boolean,
) {
  const kickoff = played ? null : match.kickoffAt
  const day = matchMoment({ ...match, status: played ? 'played' : 'scheduled' }, now, {
    inHeader: true,
    // The time stands at the end of the line, not behind the day.
    withoutTime: kickoff !== null,
  })
  const round = `${match.round.charAt(0).toLowerCase()}${match.round.slice(1)}`
  const competition = [match.competition, round].filter((part) => part !== '').join(', ')

  return {
    date: day.time,
    dateTime: kickoff === null ? day.dateTime : kickoff.toISOString(),
    rest: ` · ${competition}${kickoff === null ? '' : ` · ${formatTime(kickoff)}`}`,
  }
}

/**
 * The moment of a match as a visitor reads it, with the value for the `time` element:
 *
 * - a match that is played, also one without a known result: the day and the year, "18 okt
 *   2026", without the weekday, because the hour and the day of the week no longer matter in a
 *   list. The year is always there, whatever day `now` is;
 * - a match with a kick-off that is still to come: the weekday, the date and the time in Dutch
 *   time, "zo 1 nov 14:30", and the moment itself;
 * - a match without one: the weekend or the day as Wikipedia has it, "weekend 12–14 februari",
 *   and the first day. Without such a text it is the weekday and the date, "zo 1 nov".
 *
 * A match still to come has its year only when it is not the year of `now`: a season runs over
 * two years. The head of the page of a match asks for `inHeader`: a played match has its
 * weekday there, "za 24 okt 2015". A list that shows the day alone, also before the kick-off,
 * asks for `withoutTime`: the weekday and the date, "zo 1 nov".
 */
export function matchMoment(
  match: Pick<PublicMatch, 'dateText' | 'kickoffAt' | 'matchDate' | 'status'>,
  now: Date,
  { inHeader = false, withoutTime = false }: { inHeader?: boolean; withoutTime?: boolean } = {},
) {
  // A match without a result has been played too: its day is all that is known (#1622).
  if (match.status === 'played' || match.status === 'result_unknown') {
    const time = inHeader ? dayWithYearFormat.format(noonOf(match.matchDate)) : formatShortDay(match.matchDate)

    return { dateTime: match.matchDate, time }
  }

  if (withoutTime) {
    return { dateTime: match.matchDate, time: upcomingDay(noonOf(match.matchDate), now) }
  }

  if (match.kickoffAt === null) {
    const time = match.dateText === null ? upcomingDay(noonOf(match.matchDate), now) : weekendText(match.dateText)

    return { dateTime: match.matchDate, time }
  }

  return {
    dateTime: match.kickoffAt.toISOString(),
    time: `${upcomingDay(match.kickoffAt, now)} ${formatTime(match.kickoffAt)}`,
  }
}

/**
 * What an own list of a club (its stadium names, its names) says with each name, in the order
 * of the list.
 * The start of a name is a season or a day, and the next start decides where the name before it
 * ends: "t/m 2018/19", the season before, when the next start is a season, and "tot 14 feb
 * 2021" when it is a day. The first name has only its end, and the last has "vanaf" with its
 * start ("vanaf 2020/21", "vanaf 14 feb 2021"). A name in the middle has its start and its
 * end: "2019/20" when it lasted one season, "2019/20 t/m 2021/22", "2019/20 tot 14 feb 2021",
 * "10 aug 2019 t/m 2020/21" or "10 aug 2019 tot 14 feb 2021". A day has a short month. One name
 * says nothing, because the name is enough.
 */
export function ownListPeriods(starts: readonly ListStart[]): (string | undefined)[] {
  const days = starts.map((start) =>
    start.startDay === null ? undefined : formatStaffDate({ date: start.startDay, precision: 'day' }),
  )

  return starts.map((start, index) => {
    const next = starts[index + 1]
    const begin = start.startSeason ?? days[index]

    if (starts.length === 1) {
      return undefined
    }

    if (next === undefined) {
      return begin === undefined ? undefined : `vanaf ${begin}`
    }

    const lastSeason = next.startSeason === null ? undefined : seasonBefore(next.startSeason)
    const end = lastSeason === undefined ? `tot ${days[index + 1] ?? ''}` : `t/m ${lastSeason}`

    if (begin === undefined) {
      return end
    }

    return begin === lastSeason ? begin : `${begin} ${end}`
  })
}

/** Who won the shoot-out and with what, "FC Twente won de strafschoppen met 4–5". */
export function shootOutText(home: boolean, opponent: string, penaltiesFor: number, penaltiesAgainst: number) {
  const winner = penaltiesFor > penaltiesAgainst ? 'sc Heerenveen' : opponent

  return `${winner} won de strafschoppen met ${homeFirst(home, penaltiesFor, penaltiesAgainst).join('–')}`
}

/**
 * What the list of stadium names of a club says with each name, in the order we saw them: one
 * name says nothing, because the name is enough, and a "vanaf" there would say the stadium
 * began when our data begins. With more, the first name has "t/m 2018/19", the last season we
 * saw it, a name in the middle has its season ("2019/20") or, when it lasted longer, "2019/20
 * t/m 2021/22", and the last has "vanaf 2020/21", the first season we saw it. They are seasons
 * of our matches: the change of a name is seldom on a day we know.
 */
export function stadiumPeriods(
  stadiums: readonly { firstSeason: string; lastSeason: string }[],
): (string | undefined)[] {
  return stadiums.map(({ firstSeason, lastSeason }, index) => {
    if (stadiums.length === 1) {
      return undefined
    }

    if (index === 0) {
      return `t/m ${lastSeason}`
    }

    if (index === stadiums.length - 1) {
      return `vanaf ${firstSeason}`
    }

    return firstSeason === lastSeason ? firstSeason : `${firstSeason} t/m ${lastSeason}`
  })
}

/**
 * The text Wikipedia gives for a date that has no time yet, as visitors say it: "12-14 februari
 * 2027" is "weekend 12–14 februari", "13 februari 2027" is "13 februari", and the list "12, 13
 * of 14 januari 2027" is "12, 13 of 14 januari". A text the function does not know stays as it
 * is.
 */
export function weekendText(dateText: string) {
  const list = dayList.exec(dateText)

  if (list !== null) {
    return list[1] ?? dateText
  }

  const days = range.exec(dateText)

  if (days !== null) {
    const [, first, firstMonth, last, lastMonth] = days

    return `weekend ${first}${firstMonth === undefined ? '' : ` ${firstMonth}`}–${last} ${lastMonth}`
  }

  const day = singleDay.exec(dateText)

  return day === null ? dateText : `${day[1]} ${day[2]}`
}

/**
 * The address of a page on the Dutch Wikipedia, or on the Wikipedia of the language the page
 * is on (`language` in `wikipedia_pages`), such as `en` for the English one.
 */
export function wikipediaUrl(title: string, language: PublicWikipediaPage['language'] = 'nl') {
  // The language comes from our own database; what is no language code is the Dutch one.
  const host = /^[a-z]{2,3}(?:-[a-z]{2,8})?$/u.test(language) ? language : 'nl'

  return `https://${host}.wikipedia.org/wiki/${encodeURI(title.replaceAll(' ', '_'))}`
}

/** A calendar day such as `2026-10-25` as a moment in the middle of that day in UTC. */
function noonOf(day: string) {
  return new Date(`${day}T12:00:00Z`)
}

/** The season before one: `2019/20` is preceded by `2018/19`. */
function seasonBefore(season: string) {
  const year = Number(season.slice(0, 4)) - 1

  return `${year}/${String((year + 1) % 100).padStart(2, '0')}`
}

/** The weekday and the date of a match still to come, with the year when it is not this one. */
function upcomingDay(moment: Date, now: Date) {
  return (yearOf(moment) === yearOf(now) ? dayFormat : dayWithYearFormat).format(moment)
}

function yearOf(moment: Date) {
  return Number(yearFormat.format(moment))
}
