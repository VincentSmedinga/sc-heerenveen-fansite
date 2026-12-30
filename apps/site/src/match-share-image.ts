import type { ResultGoal, ScheduledMatch } from '@fansite/db/match-records'

import type { MatchCard, MatchCardGoal } from './match-share-card'

import { reasonOf } from './errors'
import { matchMoment, weekendText } from './match-format'
import { matchCardAlt, matchCardElement } from './match-share-card'
import { urlOf } from './metadata'
import { shortOpponentNames } from './player-name'
import { getPreviewMatch, getPublicRecord, getResultGoals, getUnrecordedMatch } from './record-data'
import { matchPageDataOf } from './record-view'
import { seasonFromSlug } from './seasons'
import { shareCardSize, shareCardVersion } from './share-card'

/** The address of the card of a match, without the mark of what it shows. */
export const matchShareImagePath = (season: string, slug: string) => `/deelafbeelding/wedstrijd/${season}/${slug}`

/**
 * The card of the match of the address `/wedstrijden/<seizoen>/<wedstrijd>` as it is now: its
 * elements, its mark and its text. Undefined when no page has that address. It throws when the
 * match or the files of the drawing can't be read.
 */
export async function loadMatchShareCard(seizoen: string, wedstrijd: string) {
  const content = await matchCardOf(seizoen, wedstrijd)

  if (content === undefined) {
    return undefined
  }

  const card = matchCardElement(content)

  return { alt: matchCardAlt(content), card, version: shareCardVersion(card) }
}

/**
 * The picture of a shared link to the page of a match, or undefined when there is no card: an
 * address without a page, or a match we can't read (logged). Then the page keeps the shield.
 */
export async function matchShareImage(seizoen: string, wedstrijd: string) {
  try {
    const loaded = await loadMatchShareCard(seizoen, wedstrijd)

    return (
      loaded && {
        alt: loaded.alt,
        ...shareCardSize,
        url: `${urlOf(matchShareImagePath(seizoen, wedstrijd))}?v=${loaded.version}`,
      }
    )
  } catch (error) {
    console.error(`Could not make the share image of /wedstrijden/${seizoen}/${wedstrijd}: ${reasonOf(error)}`)

    return undefined
  }
}

const longDayFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  weekday: 'long',
  year: 'numeric',
})

const timeFormat = new Intl.DateTimeFormat('nl-NL', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Amsterdam',
})

/** The competitions whose rounds say nothing on the card. */
const leagues = ['Eredivisie', 'Eerste divisie']

type Match = ScheduledMatch['match']

/** What every card of a match says, whatever its state. */
function headOf(match: Match) {
  const round = `${match.round.charAt(0).toLowerCase()}${match.round.slice(1)}`
  // Without a kick-off, the day of a match to come may be a whole weekend.
  const weekend =
    match.status === 'scheduled' && match.kickoffAt === null && match.dateText !== null
      ? `${weekendText(match.dateText)} ${match.matchDate.slice(0, 4)}`
      : undefined

  return {
    competition: match.competition,
    day: weekend ?? matchMoment({ ...match, status: 'played' }, new Date(), { inHeader: true }).time,
    home: match.home,
    longDay: weekend ?? longDayFormat.format(new Date(`${match.matchDate}T00:00:00Z`)),
    opponent: match.opponent,
    round: leagues.includes(match.competition) || round === '' ? undefined : round,
  }
}

/** The card of a match with a result. */
function playedCard(match: Match, goals: MatchCardGoal[]): MatchCard {
  if (match.goalsFor === null || match.goalsAgainst === null) {
    return { ...headOf(match), state: { kind: 'unknown-result' } }
  }

  return {
    ...headOf(match),
    state: {
      extraTime: match.extraTime,
      goals,
      goalsAgainst: match.goalsAgainst,
      goalsFor: match.goalsFor,
      kind: 'played',
      penalties:
        match.penaltiesFor !== null && match.penaltiesAgainst !== null
          ? { against: match.penaltiesAgainst, for: match.penaltiesFor }
          : null,
    },
  }
}

/** The card of a match without a stand: to be played, being played, or called off. */
function toPlayCard(match: Match): MatchCard {
  const calledOff = { cancelled: 'afgelast', postponed: 'uitgesteld' }
  const time =
    match.status === 'postponed' || match.status === 'cancelled'
      ? calledOff[match.status]
      : match.kickoffAt === null
        ? undefined
        : timeFormat.format(match.kickoffAt)

  return { ...headOf(match), state: { kind: 'to-play', stadium: match.stadium ?? undefined, time } }
}

/** The name of a scorer on the card: the surname, with the lead of a namesake. */
const surnameOf = (lead: string | undefined, surname: string) =>
  lead === undefined || lead === '' ? surname : `${lead} ${surname}`

const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

type ShortenedName = Parameters<typeof shortOpponentNames>[0][number]

/** The same order as the page: a match with a record, without one, then still to be played. */
async function matchCardOf(seizoen: string, wedstrijd: string): Promise<MatchCard | undefined> {
  const season = seasonFromSlug(seizoen)

  if (season === undefined) {
    return undefined
  }

  const recorded = await getPublicRecord(season, wedstrijd)

  if (recorded !== undefined) {
    const { match } = recorded

    return match.status === 'played' ? playedCard(match, recordGoals(recorded)) : toPlayCard(match)
  }

  const unrecorded = await getUnrecordedMatch(season, wedstrijd)

  if (unrecorded !== undefined) {
    const { match } = unrecorded

    return match.status === 'played'
      ? playedCard(match, resultGoals(await getResultGoals(match.id)))
      : { ...headOf(match), state: { kind: 'unknown-result' } }
  }

  const preview = await getPreviewMatch(season, wedstrijd)

  return preview && toPlayCard(preview.match)
}

/** The goals of a record, each with the short name of its scorer. */
function recordGoals(recorded: Parameters<typeof matchPageDataOf>[0]): MatchCardGoal[] {
  const data = matchPageDataOf(recorded, [], true)
  const byId = new Map(data.players.map((player) => [player.id, player]))
  const scored = data.goals.flatMap((goal) => {
    const player = goal.playerId === null ? undefined : byId.get(goal.playerId)
    const name = player?.name ?? goal.scorerName

    return name === undefined ? [] : [{ goal, name, player }]
  })
  const short = shortNames(
    scored.map(({ name, player }) => ({
      name: [name.givenName, name.surname].filter(Boolean).join(' '),
      person: player?.person,
    })),
  )

  return scored.map(({ goal, name, player }, index) => ({
    ...goal,
    // A name in two parts is one of ours; a name in one part is shortened like an opponent.
    scorer:
      name.givenName !== undefined && name.surname !== ''
        ? surnameOf(player?.lead, capital(name.surname))
        : short[index]!,
  }))
}

/** The goals of a match without a record, each with the short name of its scorer. */
function resultGoals(goals: ResultGoal[]): MatchCardGoal[] {
  const short = shortNames(
    goals.map((goal) => ({
      name: goal.sourceName,
      person: {
        personFamilyName: goal.familyName,
        personFamilyNamePrefix: goal.familyNamePrefix,
        personGivenName: goal.givenName,
      },
    })),
  )

  return goals.map((goal, index) => ({ ...goal, scorer: short[index]! }))
}

/**
 * The names without the given name, as the page of a match writes an opponent. Each name goes
 * in once, or someone who scored twice would count as their own namesake.
 */
function shortNames(players: ShortenedName[]) {
  const distinct = [...new Map(players.map((player) => [player.name, player])).values()]
  const short = shortOpponentNames(distinct)
  const byName = new Map(distinct.map(({ name }, index) => [name, short[index]!]))

  return players.map(({ name }) => surnameOf(byName.get(name)!.lead, capital(byName.get(name)!.shortName)))
}
