/*
 * How the site shows the news to visitors: the day or date and time of an item, in Dutch time.
 * The database holds UTC.
 */

import { formatTime } from '@fansite/shared/time'

import { isYoutubeSource } from './register'

const timeZone = 'Europe/Amsterdam'

/**
 * The days that get a time: today and the six days before it. Further back the hour no longer
 * matters, so older news gets the short weekday and the date, which makes "wo" clear again. The
 * time of a discussion follows the same rule.
 */
const daysWithTime = 7

const weekdayFormat = new Intl.DateTimeFormat('nl-NL', { timeZone, weekday: 'short' })

const dayAndDateFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'short',
  timeZone,
  weekday: 'short',
})

const dayAndDateWithYearFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'short',
  timeZone,
  weekday: 'short',
  year: 'numeric',
})

const articleDateFormat = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone, year: 'numeric' })

const clockFormat = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  hour: 'numeric',
  hourCycle: 'h23',
  minute: 'numeric',
  month: 'numeric',
  second: 'numeric',
  timeZone,
  year: 'numeric',
})

/** The moment as the `datetime` of a `time` element. */
export function dateTimeOf(moment: Date) {
  return moment.toISOString()
}

/**
 * The Dutch calendar day of a moment as the `datetime` of a `time` element, such as
 * `2026-10-25`: the day that the date of `formatArticleDate` names.
 */
export function dayOf(moment: Date) {
  const { day, month, year } = clockAt(moment)

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * The facts about an episode as short texts for a `NewsItem`: "YouTube" for an episode we read
 * with the YouTube Data API, the season and the number, such as "seizoen 9, aflevering 16" or
 * "aflevering 120", and the duration, such as "37 min". A fact the feed did not give is left
 * out, and so is a season without an episode number, because a season alone says little.
 * "YouTube" is first, so it follows the name of the podcast. The terms of YouTube ask for it
 * at each episode (issue 2571).
 */
export function episodeDetails({
  durationSeconds,
  episodeNumber,
  seasonNumber,
  sourceDomain,
}: {
  durationSeconds: null | number
  episodeNumber: null | number
  seasonNumber: null | number
  sourceDomain: string
}) {
  return [
    isYoutubeSource({ domain: sourceDomain }) ? 'YouTube' : undefined,
    episodeNumber === null
      ? undefined
      : `${seasonNumber === null ? '' : `seizoen ${seasonNumber}, `}aflevering ${episodeNumber}`,
    durationSeconds === null ? undefined : formatDuration(durationSeconds),
  ].filter((detail) => detail !== undefined)
}

/**
 * The date of an article as a visitor reads it, in Dutch time and with the year: "25 oktober
 * 2026". An article is dated by the day, not by the hour.
 */
export function formatArticleDate(moment: Date) {
  return articleDateFormat.format(moment)
}

/**
 * The day of an article for a line in a list, in Dutch time: "zo 25 okt", with the year when it
 * is not this year. An article is dated by the day, so it has no time.
 */
export function formatArticleDay(moment: Date, now: Date) {
  return formatDayAndDate(moment, now)
}

/**
 * The short weekday and the date in the Netherlands, such as "wo 21 okt", with the year when it
 * is not this year: "di 14 okt 2025". With the date next to it, "wo" is clear however long ago.
 */
export function formatDayAndDate(moment: Date, now: Date) {
  return (clockAt(moment).year === clockAt(now).year ? dayAndDateFormat : dayAndDateWithYearFormat).format(moment)
}

/**
 * The short weekday and the time of day in the Netherlands, such as "wo 14:05". Within seven
 * days a weekday never appears twice, and the time stays right in a page from the cache.
 */
export function formatDayAndTime(moment: Date) {
  return `${weekdayFormat.format(moment)} ${formatTime(moment)}`
}

/**
 * The time of the last post of a discussion as a visitor reads it, in Dutch time. Of today it
 * is the time alone, such as "13:28". Of the six days before it is the short weekday and the
 * time, as for the news: "wo 14:05". Anything older is the short weekday and the date, such as
 * "wo 16 okt", with the year when it is not this year. A moment after now, from a clock that is
 * ahead, counts as today.
 */
export function formatDiscussionTime(moment: Date, now: Date) {
  if (moment >= startOfDay(now, 0)) {
    return formatTime(moment)
  }
  if (moment >= weekdayStart(now)) {
    return formatDayAndTime(moment)
  }

  return formatDayAndDate(moment, now)
}

/**
 * How long an episode lasts as a visitor reads it, in whole minutes: "37 min", "1 uur" or "1
 * uur 12 min". A duration under half a minute still counts as "1 min", because "0 min" says
 * nothing.
 */
export function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) {
    return `${rest} min`
  }

  return rest === 0 ? `${hours} uur` : `${hours} uur ${rest} min`
}

/**
 * The time of a podcast episode as a visitor reads it, in Dutch time. Within seven days it is
 * the short weekday and the time, such as "wo 14:05", as for the news. Anything older is the
 * short weekday and the date, such as "wo 21 okt", with the year when it is not this year: the
 * list of episodes goes back years, so a date without a year would be unclear.
 */
export function formatEpisodeTime(moment: Date, now: Date) {
  if (moment >= weekdayStart(now)) {
    return formatDayAndTime(moment)
  }

  return formatDayAndDate(moment, now)
}

/**
 * The time of a news item as a visitor reads it, in Dutch time. Of today and the six days
 * before it is the short weekday and the time, such as "wo 14:05". Anything older is the short
 * weekday and the date, such as "wo 21 okt", without the time, with the year when it is not
 * this year: the news has no limit in time. A moment after now, from a clock that is ahead,
 * counts as today.
 */
export function formatNewsTime(moment: Date, now: Date) {
  if (moment >= weekdayStart(now)) {
    return formatDayAndTime(moment)
  }

  return formatDayAndDate(moment, now)
}

/**
 * The date and the time of day of a saved version in Dutch time, such as "25 oktober 2026 om
 * 14:05". An editor wants the minute: two versions are often saved on one day.
 */
export function formatVersionTime(moment: Date) {
  return `${articleDateFormat.format(moment)} om ${formatTime(moment)}`
}

/**
 * The start of the days that get a time: the first moment of the Dutch day six days before
 * today.
 */
export function weekdayStart(now: Date) {
  return startOfDay(now, daysWithTime - 1)
}

/** The first moment of this week in the Netherlands: Monday at 00:00, Dutch time. */
export function weekStart(now: Date) {
  const { day, month, year } = clockAt(now)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()

  return startOfDay(now, (weekday + 6) % 7)
}

/** What the clock and the calendar in the Netherlands show at this moment. */
function clockAt(moment: Date) {
  const parts = Object.fromEntries(clockFormat.formatToParts(moment).map(({ type, value }) => [type, Number(value)]))

  return {
    day: parts['day'] ?? NaN,
    hour: parts['hour'] ?? NaN,
    minute: parts['minute'] ?? NaN,
    month: parts['month'] ?? NaN,
    second: parts['second'] ?? NaN,
    year: parts['year'] ?? NaN,
  }
}

/**
 * How far the Dutch clock is ahead of UTC at this moment, in milliseconds: one or two hours.
 */
function offsetAt(moment: Date) {
  const { day, hour, minute, month, second, year } = clockAt(moment)
  const wholeSeconds = moment.getTime() - moment.getUTCMilliseconds()

  return Date.UTC(year, month - 1, day, hour, minute, second) - wholeSeconds
}

/**
 * The first moment of the Dutch day that is `daysBefore` days before the Dutch day of `now`.
 */
function startOfDay(now: Date, daysBefore: number) {
  const { day, month, year } = clockAt(now)
  // Midnight on that day by the Dutch clock, written as if it were UTC. Date.UTC counts the
  // days across months.
  const midnight = Date.UTC(year, month - 1, day - daysBefore)
  // The clock may change between this guess and the real moment, so the offset is looked up
  // again.
  const guess = midnight - offsetAt(new Date(midnight))

  return new Date(midnight - offsetAt(new Date(guess)))
}
