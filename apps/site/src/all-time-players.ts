import type { listAllMatchGoals } from '@fansite/db/queries'

import type { PersonTraits } from './goal-groups'

import { type CompetitionChoice, countsFor } from './competition'
import { shootOutOf } from './match-result'
import {
  keyOf,
  partlyKnownScorers,
  type ScorerGoal,
  scorerLine,
  scorersByPlace,
  scorersCoverage,
  scorerSortName,
  type TopScorer,
  topScorersOf,
} from './matches'
import { playerHref } from './player-address'
import { listText } from './player-career'
import { type NameParts, personNameParts, personSortName } from './player-name'
import { cutTopPlaces } from './top-places'

/**
 * The figures of the players over every season, for the theme pages Doelpunten (all seasons)
 * and Selecties of Spelers. The matches have the season, the day and the opponent, which the
 * the list of the matches with more goals needs, and the goals. Nothing here lists matches,
 * minutes, assists or cards per player: we have line-ups for part of the seasons only (see
 * `lineupLine`).
 */

/** A match of any season with its goals, as `getAllTimeMatches` gives it. */
export type AllTimeMatch = Awaited<ReturnType<typeof listAllMatchGoals>>[number]

/** How many places the card Doelpuntenmakers shows. The page of the whole list has them all. */
export const scorersShown = 10

/** How many places the short lists of the penalties have. */
export const shortListPlaces = 5

/** A place of a list of scorers, with the years each player was with the club. */
export type YearsPlace = {
  goals: number
  players: [TopScorer & { years: string }, ...(TopScorer & { years: string })[]]
  position: number
}

/** The seasons a scorer was with the club as years: `2012/13` and `2013/14` are `2012–2014`. */
export function yearsAtClub(seasons: readonly string[] | undefined): string {
  const years = (seasons ?? []).map((season) => Number(season.slice(0, 4))).filter((year) => !Number.isNaN(year))

  if (years.length === 0) {
    return '–'
  }

  return `${Math.min(...years)}–${Math.max(...years) + 1}`
}

/** The person a key of `keyOf` stands for, or undefined for a goal without a person. */
export const personOfKey = (key: string) =>
  key.startsWith('person:') ? Number(key.slice('person:'.length)) : undefined

/**
 * The scorers of all time: every place, the first ten of them for the card, how many people
 * scored, and the first season, from which the list counts. The count is the one of the card of
 * a season, so a person who scored in two seasons is one row. A player who shares the tenth
 * place is in the first ten, so a place never splits.
 */
export function allTimeScorersOf(
  matches: readonly AllTimeMatch[],
  choice: CompetitionChoice,
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>,
) {
  const scorers = topScorersOf([...matches], choice)
  const withYears = (list: TopScorer[]): YearsPlace[] =>
    scorersByPlace(list).map((place) => ({
      ...place,
      players: place.players.map((player) => {
        const person = personOfKey(player.id)

        return { ...player, years: yearsAtClub(person === undefined ? undefined : seasonsOfPerson.get(person)) }
      }) as YearsPlace['players'],
    }))

  return {
    all: withYears(scorers),
    since: matches.map((match) => match.season).sort()[0],
    top: withYears(scorers.filter((scorer) => scorer.position <= scorersShown)),
    total: scorers.length,
  }
}

/** How many seasons the card Clubtopscorer per seizoen shows. */
export const clubTopScorerSeasonsShown = 5

/** The top scorer or scorers of one season, with the goals they share. */
export type ClubTopScorerSeason = {
  goals: number
  /** Whether we don't know the scorers of some of the matches of the season. */
  incomplete: boolean
  players: [TopScorer, ...TopScorer[]]
  season: string
  /**
   * For a season whose scorers we know too few of to name a top scorer (#2610): the sentence
   * that says of how many goals we know the maker.
   */
  unknown?: string
}

/**
 * The club top scorer of every season, the newest first: the first place of the list of goal
 * scorers of that season, counted as the card of a season counts it (`topScorersOf`), so the
 * two cards agree. Players who share the first place are all in the row. A season without a
 * goal of ours by a known scorer has no row, and a season whose competition has no match in
 * the choice has none either. `incomplete` says that some played matches of the season have no
 * scorers, so the top scorer may have scored more. A season under the limit of the scorers has
 * `unknown`: the card and the table then name nobody. Its `players` and `goals` stay what we
 * know, which the records count (`playerRecordsOf`).
 */
export function clubTopScorersOf(matches: readonly AllTimeMatch[], choice: CompetitionChoice) {
  const bySeason = new Map<string, AllTimeMatch[]>()

  for (const match of matches) {
    bySeason.set(match.season, [...(bySeason.get(match.season) ?? []), match])
  }

  const rows: ClubTopScorerSeason[] = []

  for (const [season, inSeason] of bySeason) {
    const [first, ...rest] = topScorersOf([...inSeason], choice).filter((scorer) => scorer.position === 1)

    if (first === undefined) {
      continue
    }

    const { known, played } = scorersCoverage([...inSeason], choice)

    const unknown = partlyKnownScorers(inSeason, choice)

    rows.push({
      goals: first.goals,
      incomplete: known < played,
      players: [first, ...rest],
      season,
      ...(unknown === undefined ? {} : { unknown }),
    })
  }

  return rows.sort((a, b) => b.season.localeCompare(a.season))
}

/** Whether a match has a played score with its goals known, as the cards of a season count. */
const isKnown = (match: AllTimeMatch) =>
  match.status === 'played' &&
  match.goalsFor !== null &&
  match.goalsAgainst !== null &&
  (match.goals.length > 0 || match.goalsFor + match.goalsAgainst === 0)

const counted = (matches: readonly AllTimeMatch[], choice: CompetitionChoice) =>
  matches.filter((match) => countsFor(match.competition, choice) && isKnown(match))

/** A player with how often he did something, for the short lists, with the place he shares. */
export type CountPlace = {
  id: string
  position: number
  scorer: ReturnType<typeof scorerLine>
  times: number
}

/** A player who scored twice or more in one match: who, how many goals, and in which match. */
export type MultipleGoals = {
  goals: number
  id: string
  match: ReturnType<typeof shootOutOf> & {
    competition: string
    date: string
    extraTime: boolean
    goalsAgainst: number
    goalsFor: number
    home: boolean
    neutral: boolean
    opponent: string
    round: string
    season: string
    stadium?: null | string
  }
  scorer: ReturnType<typeof scorerLine>
  /** What a list is put in order by for the scorer (see `scorerSortName`). */
  sortName: string
}

/** The first `places` places of a count per player, with all who share the last of them. */
export function countPlaces(counts: Map<string, { goal: ScorerGoal; times: number }>, places: number): CountPlace[] {
  const sorted = [...counts.entries()]
    .map(([id, { goal, times }]) => ({ id, scorer: scorerLine(goal), sort: scorerSortName(goal), times }))
    .sort(
      (a, b) =>
        b.times - a.times ||
        a.sort.localeCompare(b.sort, 'nl') ||
        (a.scorer.givenName ?? '').localeCompare(b.scorer.givenName ?? '', 'nl'),
    )

  return sorted
    .map((entry) => ({
      id: entry.id,
      position: sorted.findIndex((other) => other.times === entry.times) + 1,
      scorer: entry.scorer,
      times: entry.times,
    }))
    .filter((place) => place.position <= places)
}

/** The top five of a count per player, cut as every top five (see `cutTopPlaces`). */
export const topCountOf = (counts: Map<string, { goal: ScorerGoal; times: number }>) =>
  cutTopPlaces(countPlaces(counts, Number.POSITIVE_INFINITY), (place) => place.position)

/** The places of a short list as rows of `TopScorersTable`; equal counts share a row. */
export function countRows(places: readonly CountPlace[]) {
  const rows: {
    goals: number
    players: [CountPlace['scorer'] & { id: string }, ...(CountPlace['scorer'] & { id: string })[]]
    position: number
  }[] = []

  for (const { id, position, scorer, times } of places) {
    const last = rows.at(-1)

    if (last?.position === position) {
      last.players.push({ ...scorer, id })
    } else {
      rows.push({ goals: times, players: [{ ...scorer, id }], position })
    }
  }

  return rows
}

/**
 * The line of the theme page Speeltijd under its key figures: the seasons whose line-ups we
 * have, from the data, and that some of them cover part of the matches only.
 */
export function lineupLine(seasons: readonly string[], current: string): string {
  const words = lineupStretches(seasons, current)

  if (words.length === 0) {
    return 'Opstellingen kennen we nog van geen enkel seizoen.'
  }

  return `Opstellingen kennen we ${listText(words)}. Van sommige seizoenen kennen we maar een deel van de wedstrijden.`
}

/**
 * The times a player scored twice or more in one match (an own goal is nobody's goal, a penalty
 * is, and the goals of a shoot-out are not in the goals of a match): every time, the most goals
 * first and then the newest first, and the players with how often they did it, `all` of them in
 * places. A match whose goals we don't know counts for nothing.
 */
export function multipleGoalsOf(matches: readonly AllTimeMatch[], choice: CompetitionChoice) {
  const list: MultipleGoals[] = []
  const perPlayer = new Map<string, { goal: ScorerGoal; times: number }>()

  for (const match of counted(matches, choice)) {
    const goals = new Map<string, { count: number; goal: ScorerGoal }>()

    for (const goal of match.goals.filter((item) => item.ours && !item.ownGoal)) {
      const key = keyOf(goal)

      goals.set(key, { count: (goals.get(key)?.count ?? 0) + 1, goal })
    }

    for (const [id, { count, goal }] of goals) {
      if (count < 2) {
        continue
      }

      list.push({
        goals: count,
        id,
        match: {
          competition: match.competition,
          date: match.matchDate,
          extraTime: match.extraTime,
          // A match with a goal of ours has its result.
          goalsAgainst: match.goalsAgainst ?? 0,
          goalsFor: match.goalsFor ?? 0,
          home: match.home,
          neutral: match.neutral,
          opponent: match.opponent,
          round: match.round,
          season: match.season,
          stadium: match.stadium,
          ...shootOutOf(match),
        },
        scorer: scorerLine(goal),
        sortName: scorerSortName(goal),
      })
      perPlayer.set(id, { goal, times: (perPlayer.get(id)?.times ?? 0) + 1 })
    }
  }

  list.sort(
    (a, b) =>
      b.goals - a.goals || b.match.date.localeCompare(a.match.date) || a.sortName.localeCompare(b.sortName, 'nl'),
  )

  return { all: countPlaces(perPlayer, Number.POSITIVE_INFINITY), list }
}

/**
 * The penalties that sc Heerenveen scored in all seasons: the top five of the players who
 * took them, `all` of those players for the list page, and the total. A penalty in a match
 * whose goals we don't know is not in it.
 */
export function penaltiesOf(matches: readonly AllTimeMatch[], choice: CompetitionChoice) {
  const perPlayer = new Map<string, { goal: ScorerGoal; times: number }>()
  let total = 0

  for (const match of counted(matches, choice)) {
    for (const goal of match.goals.filter((item) => item.ours && item.penalty && !item.ownGoal)) {
      const key = keyOf(goal)

      perPlayer.set(key, { goal, times: (perPlayer.get(key)?.times ?? 0) + 1 })
      total += 1
    }
  }

  return { all: countPlaces(perPlayer, Number.POSITIVE_INFINITY), top: topCountOf(perPlayer), total }
}

/**
 * The seasons whose line-ups we have, as the words of a sentence, from the data. Seasons that
 * follow each other are one stretch (`van 1992/93 tot en met 2005/06`), and a stretch that
 * reaches the current season is open (`vanaf 2026/27`). No season has no words.
 */
function lineupStretches(seasons: readonly string[], current: string): string[] {
  const start = (season: string) => Number(season.slice(0, 4))
  const stretches: { from: string; to: string }[] = []

  for (const season of [...seasons].sort()) {
    const last = stretches.at(-1)

    if (last !== undefined && start(season) - start(last.to) === 1) {
      last.to = season
    } else {
      stretches.push({ from: season, to: season })
    }
  }

  return stretches.map(({ from, to }) =>
    to === current ? `vanaf ${from}` : from === to ? `in ${from}` : `van ${from} tot en met ${to}`,
  )
}

/** The key of a match in the addresses of its page: season, competition and round. */
export const matchKey = (season: string, competition: string, round: string) => `${season}|${competition}|${round}`

/** One record: the figure, and everyone who shares it. */
export type PlayerRecord = { entries: [RecordEntry, ...RecordEntry[]]; value: number }

/** The four records of the players, each of them missing when the data has nothing for it. */
export type PlayerRecords = {
  fastest?: PlayerRecord
  mostInSeason?: PlayerRecord
  oldest?: PlayerRecord
  youngest?: PlayerRecord
}

/** What one record says about a goal: the player, the match and the figure behind it. */
export type RecordEntry = {
  /** The age on the day of the match, for the youngest and the oldest scorer. */
  age?: { days: number; years: number }
  id: string
  /** The match, for every record but the most goals in a season, with what its line shows. */
  match?: Pick<
    AllTimeMatch,
    | 'extraTime'
    | 'goalsAgainst'
    | 'goalsFor'
    | 'home'
    | 'neutral'
    | 'opponent'
    | 'penaltiesAgainst'
    | 'penaltiesFor'
    | 'round'
    | 'season'
    | 'stadium'
  > & { competition: string; date: string }
  /** The minute, for the fastest goal. */
  minute?: number
  scorer: ReturnType<typeof scorerLine>
  season: string
}

/** A date `YYYY-MM-DD` as a number of days, so a difference is a number of days. */
const dayNumber = (date: string) => {
  const [year = 0, month = 1, day = 1] = date.slice(0, 10).split('-').map(Number)

  return Date.UTC(year, month - 1, day) / 86_400_000
}

/** What the line of a match under a record shows. */
const whereOf = (match: AllTimeMatch): NonNullable<RecordEntry['match']> => ({
  competition: match.competition,
  date: match.matchDate,
  extraTime: match.extraTime,
  goalsAgainst: match.goalsAgainst,
  goalsFor: match.goalsFor,
  home: match.home,
  neutral: match.neutral,
  opponent: match.opponent,
  penaltiesAgainst: match.penaltiesAgainst,
  penaltiesFor: match.penaltiesFor,
  round: match.round,
  season: match.season,
  stadium: match.stadium,
})

/** The age on a day, in whole years and the days since the last birthday. */
export function ageOnDay(birthDate: string, day: string): undefined | { days: number; years: number } {
  const [birthYear = 0, birthMonth = 1, birthDay = 1] = birthDate.slice(0, 10).split('-').map(Number)
  const year = Number(day.slice(0, 4))

  if (dayNumber(day) < dayNumber(birthDate)) {
    return undefined
  }

  let years = year - birthYear

  // A birthday on 29 February is on 1 March in a year that has none.
  const birthdayIn = (inYear: number) => {
    const leap = new Date(Date.UTC(inYear, 1, 29)).getUTCMonth() === 1

    return birthMonth === 2 && birthDay === 29 && !leap
      ? `${inYear}-03-01`
      : `${inYear}-${pad(birthMonth)}-${pad(birthDay)}`
  }

  if (dayNumber(day) < dayNumber(birthdayIn(year))) {
    years -= 1
  }

  return { days: dayNumber(day) - dayNumber(birthdayIn(birthYear + years)), years }
}

const pad = (value: number) => String(value).padStart(2, '0')

/** A record of goals: the figure, and everyone who shares it, the earliest first. */
export type Feat = { entries: [FeatEntry, ...FeatEntry[]]; value: number }

/** One holder of a record of the page Records of Spelers: in a match, or in a calendar year. */
export type FeatEntry = Pick<RecordEntry, 'id' | 'match' | 'scorer'> & {
  /** The stoppage time of the minute, for the latest goal. */
  stoppage?: number
  /** The calendar year, for the most goals in a year, which has no match. */
  year?: string
}

/**
 * The records of the goals that only the page Records of Spelers has: the most goals of one
 * player in a match and in a calendar year, the fastest hat-trick and the latest goal. A record
 * the data has nothing for is left out. `goals` and `timed` say how many goals of ours we count
 * and of how many of them we know the minute.
 */
export type PlayerFeats = {
  goals: number
  hattrick?: Feat
  latest?: Feat
  mostInMatch?: Feat
  mostInYear?: Feat
  timed: number
}

/** A person of the squads, as `getSquadPeople` gives them. */
export type SquadPerson = {
  familyName: null | string
  familyNamePrefix: null | string
  givenName: null | string
  slug: null | string
}

export type SquadSeasons = ReturnType<typeof squadSeasonsOf>

type Goal = AllTimeMatch['goals'][number]

type SquadRowPlayer = NameParts & { href: string | undefined; id: string; years: string }

/**
 * The records of the players: the most goals in one season (the first place of the card
 * Clubtopscorer per seizoen, so the two agree), the most in one match, the youngest and the
 * oldest scorer, and the fastest goal. A goal counts when it is one of ours and not an own
 * goal, in a match whose goals we know. The age is in whole years and days on the day of the
 * match, from a full date of birth, so a player known by a year or a month alone is not in the
 * youngest or the oldest. The fastest goal needs a minute from 1 to 90. Players who share a
 * record are all in it, once for each season or match. `birthDates` maps a person to the full
 * date of birth. The matches of one season (`scope` is `season`) have no most goals in a
 * season: the first place of Doelpuntenmakers says it already.
 */
export function playerRecordsOf(
  matches: readonly AllTimeMatch[],
  choice: CompetitionChoice,
  birthDates: ReadonlyMap<number, string>,
  scope: 'all' | 'season' = 'all',
): PlayerRecords {
  const records: PlayerRecords = {}
  const bestOf = (entries: { entry: RecordEntry; score: number }[], best: 'high' | 'low') => {
    const [first] = entries

    if (first === undefined) {
      return undefined
    }

    const target = entries.reduce(
      (value, { score }) => (best === 'high' ? Math.max(value, score) : Math.min(value, score)),
      first.score,
    )
    const winners = entries.filter(({ score }) => score === target).map(({ entry }) => entry)
    const [head, ...rest] = winners

    return head === undefined ? undefined : { entries: [head, ...rest] as PlayerRecord['entries'], value: target }
  }
  const sorted = (list: RecordEntry[]) =>
    list.sort((a, b) => (a.match?.date ?? '').localeCompare(b.match?.date ?? '') || a.id.localeCompare(b.id))

  const seasons = clubTopScorersOf(matches, choice)
  const topSeason = seasons.reduce((most, { goals }) => Math.max(most, goals), 0)

  if (topSeason > 0 && scope === 'all') {
    const entries = seasons
      .filter(({ goals }) => goals === topSeason)
      .flatMap(({ players, season }) =>
        players.map((player): RecordEntry => ({ id: player.id, scorer: player, season })),
      )
      .sort((a, b) => a.season.localeCompare(b.season) || a.id.localeCompare(b.id))
    const [head, ...rest] = entries

    if (head !== undefined) {
      records.mostInSeason = { entries: [head, ...rest], value: topSeason }
    }
  }

  const youngOld: { entry: RecordEntry; score: number }[] = []
  const quick: { entry: RecordEntry; score: number }[] = []

  for (const match of counted(matches, choice)) {
    const where = whereOf(match)
    for (const goal of match.goals.filter((item) => item.ours && !item.ownGoal)) {
      const key = keyOf(goal)
      const entry = (extra: Partial<RecordEntry>): RecordEntry => ({
        id: key,
        match: where,
        scorer: scorerLine(goal),
        season: match.season,
        ...extra,
      })

      if (goal.minute !== null && goal.minute >= 1 && goal.minute <= 90) {
        quick.push({ entry: entry({ minute: goal.minute }), score: goal.minute })
      }

      const person = personOfKey(key)
      const born = person === undefined ? undefined : birthDates.get(person)
      const age = born === undefined ? undefined : ageOnDay(born, match.matchDate)

      if (born !== undefined && age !== undefined) {
        youngOld.push({ entry: entry({ age }), score: dayNumber(match.matchDate) - dayNumber(born) })
      }
    }
  }

  const fastest = bestOf(quick, 'low')
  const youngest = bestOf(youngOld, 'low')
  const oldest = bestOf(youngOld, 'high')

  // A player with two goals at the same minute, or two on the day of the record, is one line.
  const once = (record: PlayerRecord | undefined): PlayerRecord | undefined => {
    if (record === undefined) {
      return undefined
    }

    const seen = new Set<string>()
    const unique = sorted(
      record.entries.filter((entry) => {
        const key = `${entry.id}|${entry.match?.date ?? entry.season}`

        return seen.has(key) ? false : (seen.add(key), true)
      }),
    )
    const [head, ...rest] = unique

    return head === undefined ? undefined : { entries: [head, ...rest], value: record.value }
  }

  const fastestRecord = once(fastest)

  if (fastestRecord !== undefined) records.fastest = fastestRecord

  // The youngest and the oldest are told in years and days, so the value is the first entry's.
  for (const [name, record] of [
    ['youngest', youngest],
    ['oldest', oldest],
  ] as const) {
    const unique = once(record)

    if (unique !== undefined) records[name] = unique
  }

  return records
}

/** A goal of which we know the minute. A match starts with minute 1, so 0 is no minute. */
const isTimed = (goal: Goal) => goal.minute !== null && goal.minute >= 1

/**
 * The records of `PlayerFeats` over the matches of the choice, counted as `playerRecordsOf`
 * counts: the goals of ours that are no own goal, in the matches whose goals we know. A
 * hat-trick needs the minute of every goal the player scored in that match, or we can't say
 * which three were the first. Players who share a record are all in it.
 */
export function playerFeatsOf(matches: readonly AllTimeMatch[], choice: CompetitionChoice): PlayerFeats {
  type Scored = { entry: FeatEntry; value: number }

  const inMatch: Scored[] = []
  const hattricks: Scored[] = []
  const last: (Scored & { order: number })[] = []
  const years = new Map<string, Scored & { date: string }>()
  let goals = 0
  let timed = 0

  for (const match of counted(matches, choice)) {
    const where = whereOf(match)
    const perPlayer = new Map<string, Goal[]>()

    for (const goal of match.goals.filter((item) => item.ours && !item.ownGoal)) {
      const key = keyOf(goal)

      goals += 1
      perPlayer.set(key, [...(perPlayer.get(key) ?? []), goal])
    }

    for (const [id, own] of perPlayer) {
      const [head] = own

      if (head === undefined) {
        continue
      }

      const scorer = scorerLine(head)
      const year = match.matchDate.slice(0, 4)
      const inYear = years.get(`${year}|${id}`)
      const inTime = own
        .filter(isTimed)
        .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0) || (a.stoppageMinutes ?? 0) - (b.stoppageMinutes ?? 0))
      const [first, , third] = inTime

      timed += inTime.length
      inMatch.push({ entry: { id, match: where, scorer }, value: own.length })
      years.set(`${year}|${id}`, {
        date: year,
        entry: { id, scorer, year },
        value: (inYear?.value ?? 0) + own.length,
      })

      if (first !== undefined && third !== undefined && inTime.length === own.length) {
        hattricks.push({ entry: { id, match: where, scorer }, value: minutesBetween(first, third) })
      }

      for (const goal of inTime) {
        const stoppage = goal.stoppageMinutes ?? 0

        last.push({
          entry: { id, match: where, scorer, ...(stoppage === 0 ? {} : { stoppage }) },
          // Any stoppage time of a minute comes before the next minute.
          order: (goal.minute ?? 0) * 1000 + stoppage,
          value: goal.minute ?? 0,
        })
      }
    }
  }

  const when = ({ entry }: Scored) => `${entry.match?.date ?? entry.year ?? ''}|${entry.id}`
  /** Everyone whose `scoreOf` is the best one, once per match or year. */
  const bestOf = <Item extends Scored>(list: Item[], scoreOf: (item: Item) => number): Feat | undefined => {
    const target = Math.max(...list.map(scoreOf))
    const winners = list.filter((item) => scoreOf(item) === target).sort((a, b) => when(a).localeCompare(when(b)))
    const [head, ...rest] = winners.filter((item, index) => index === 0 || when(item) !== when(winners[index - 1]!))

    return head === undefined
      ? undefined
      : { entries: [head.entry, ...rest.map((item) => item.entry)], value: head.value }
  }
  const mostInMatch = bestOf(inMatch, (item) => item.value)
  const mostInYear = bestOf([...years.values()], (item) => item.value)
  const hattrick = bestOf(hattricks, (item) => -item.value)
  const latest = bestOf(last, (item) => item.order)

  return {
    goals,
    timed,
    ...(mostInMatch === undefined ? {} : { mostInMatch }),
    ...(mostInYear === undefined ? {} : { mostInYear }),
    ...(hattrick === undefined ? {} : { hattrick }),
    ...(latest === undefined ? {} : { latest }),
  }
}

/**
 * What the squads say over all seasons, for the key figures of the theme page Selecties of
 * Spelers: the people with a row in the squad of a season (the ones the overview counts), the
 * seasons that have such a row, the countries those people come from (`traits` has the country
 * of a person who has one) and the most seasons one of them was in a squad. A person who left
 * and came back counts each season once, as the card Meeste seizoenen in de selectie does.
 * `since` is the first season with a squad, or undefined when there is none.
 */
export function playerSquadsOf(
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>,
  traits: ReadonlyMap<number, Pick<PersonTraits, 'country'>>,
) {
  const seasons = new Set<string>()
  const countries = new Set<string>()
  let longest = 0

  for (const [person, list] of seasonsOfPerson) {
    const own = new Set(list)
    const country = traits.get(person)?.country

    for (const season of own) {
      seasons.add(season)
    }

    if (country !== undefined && country !== null && country !== '') {
      countries.add(country)
    }

    longest = Math.max(longest, own.size)
  }

  return {
    countries: countries.size,
    longest,
    players: [...seasonsOfPerson.values()].filter((list) => list.length > 0).length,
    seasons: seasons.size,
    since: [...seasons].sort()[0],
  }
}

/**
 * The card Meeste seizoenen in de selectie: the top five of the people who were in the squad
 * of the most seasons, as the rows of `TopScorersTable` (`goals` is the number of
 * seasons) with the years each was with the club. A person who left and came back counts each
 * season once, and the count is the one of the seasons of the person (`seasonsOfPerson`), so
 * it agrees with the number of seasons on the page of the player. Players who share a place
 * stand by name; a group on the edge that is too large is `left` out (see `cutTopPlaces`). A
 * person we know no name of is left out. `all` has every one of them, for the list page, and
 * `total` how many they are.
 */
export function squadSeasonsOf(
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>,
  people: ReadonlyMap<number, SquadPerson>,
) {
  const counted = [...seasonsOfPerson.entries()].flatMap(([id, seasons]) => {
    const person = people.get(id)
    const parts = person === undefined ? undefined : personNameParts(personNames(person))

    return person === undefined || parts === undefined
      ? []
      : [
          {
            count: new Set(seasons).size,
            href: playerHref(person.slug),
            id,
            parts,
            sort: personSortName(personNames(person)),
            years: yearsAtClub(seasons),
          },
        ]
  })
  const sorted = counted.sort((a, b) => b.count - a.count || a.sort.localeCompare(b.sort, 'nl') || a.id - b.id)
  const placed = sorted.map((entry) => ({
    ...entry,
    position: sorted.findIndex((other) => other.count === entry.count) + 1,
  }))
  const { left, shown } = cutTopPlaces(placed, (entry) => entry.position)
  const rowsOf = (entries: typeof shown) => {
    const rows: {
      goals: number
      players: [SquadRowPlayer, ...SquadRowPlayer[]]
      position: number
    }[] = []

    for (const entry of entries) {
      const player = { ...entry.parts, href: entry.href, id: `person:${entry.id}`, years: entry.years }
      const last = rows.at(-1)

      if (last?.position === entry.position) {
        last.players.push(player)
      } else {
        rows.push({ goals: entry.count, players: [player], position: entry.position })
      }
    }

    return rows
  }

  // Those on the edge who are too many to name: how many, and the seasons each of them has.
  return {
    all: rowsOf(placed),
    left: { count: left.length, seasons: left[0]?.count ?? 0 },
    rows: rowsOf(shown),
    total: placed.length,
  }
}

/**
 * The minutes from the first to the third goal of a player. Stoppage time counts as minutes
 * after 45, 90, 105 or 120. A first goal in the stoppage time of an earlier half counts as that
 * minute without the stoppage time, as we don't know how long the half went on.
 */
function minutesBetween(first: Goal, third: Goal) {
  const from = (first.minute ?? 0) + (first.minute === third.minute ? (first.stoppageMinutes ?? 0) : 0)

  return (third.minute ?? 0) + (third.stoppageMinutes ?? 0) - from
}

export const personNames = (person: SquadPerson) => ({
  personFamilyName: person.familyName,
  personFamilyNamePrefix: person.familyNamePrefix,
  personGivenName: person.givenName,
})
