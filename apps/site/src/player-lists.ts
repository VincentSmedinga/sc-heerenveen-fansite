import type { Competition, PlayerPosition } from '@fansite/db/schema'

import { cardsCounted } from '@fansite/shared/match-report'

import { type CompetitionChoice, competitionMembers, competitionQuery, countsFor, optionsOf } from './competition'
import {
  playerAssistsListAddress,
  playerCardsListAddress,
  playerCleanSheetsListAddress,
  playerGoalsListAddress,
} from './player-address'
import {
  byClock,
  byMatch,
  goalCompetitionOptions,
  goalSeasonsOf,
  hasGoalsPage,
  type PlayerListSeason,
} from './player-goal-list'
import {
  type AppearanceCard,
  assistsKnownInSeason,
  type CareerMatch,
  coverage,
  playedWholeMatch,
  type PlayerSeasonFacts,
} from './player-seasons'

/**
 * The lists of a player besides his goals (`player-goal-list.ts`): his assists, his cards and
 * his clean sheets (#2526), and which of the four lists he has.
 */

/** The four lists of a player, in the order of the switch. */
export const listKinds = ['goals', 'assists', 'cards', 'cleanSheets'] as const

/** An assist of his, as the page shows it under its match. */
export type ListedAssist = {
  minute: number | undefined
  stoppage: number | undefined
  /** We don't know the goal, so the line has no minute (#2840). */
  unplaced?: true
}

/** A card of his; the two yellow cards of one match are one `geel-rood`. */
export type ListedCard = ListedAssist & { kind: AppearanceCard['kind'] }

export type ListKind = (typeof listKinds)[number]

/** Clean sheets are only counted for a goalkeeper and a defender. */
export const keepsCleanSheets = (line: PlayerPosition | undefined) => line === 'doelman' || line === 'verdediger'

const seasonsOfHim = (facts: PlayerSeasonFacts) => [...new Set(facts.players.map((row) => row.season))].sort().reverse()

type Found<Event> = { event: Event; match: CareerMatch }

/** His assists, each with its match. */
function assistsOf(facts: PlayerSeasonFacts): Found<ListedAssist>[] {
  const seasons = new Set(seasonsOfHim(facts))

  return facts.assists.flatMap(({ match, minute, season, stoppage, unplaced }) =>
    match === undefined || !seasons.has(season)
      ? []
      : [
          {
            event: {
              minute: minute ?? undefined,
              stoppage: stoppage ?? undefined,
              ...(unplaced ? { unplaced } : {}),
            },
            match,
          },
        ],
  )
}

/**
 * His cards in the reports that count, and those of the matches without one that the pages of
 * the seasons name (#2729). A yellow-red card takes the yellow card before it with it: the two
 * are one line, that counts as two cards (`cardsOfLine`).
 */
function cardsOf(facts: PlayerSeasonFacts): Found<ListedCard>[] {
  const seasons = new Set(seasonsOfHim(facts))

  const unreported = new Map<number, { cards: AppearanceCard[]; match: CareerMatch }>()

  for (const { match, ...card } of facts.unreportedCards ?? []) {
    const found = unreported.get(match.id) ?? { cards: [], match }

    found.cards.push(card)
    unreported.set(match.id, found)
  }

  return [...facts.appearances, ...[...unreported.values()].map((one) => ({ ...one, season: one.match.season }))]
    .filter(({ season }) => seasons.has(season))
    .flatMap(({ cards = [], match }) => {
      const sentOffTwice = cards.some((card) => card.kind === 'geel-rood')

      return cards
        .filter((card) => !(sentOffTwice && card.kind === 'geel'))
        .map(({ kind, minute, stoppage }) => ({
          event: { kind, minute: minute ?? undefined, stoppage: stoppage ?? undefined },
          match,
        }))
    })
}

/** How many cards a line of the list counts for, as Speeltijd and Per seizoen count them. */
function cardsOfLine({ kind }: ListedCard) {
  const { red, yellow } = cardsCounted([kind])

  return red + yellow
}

/** The matches in which he kept a clean sheet, as Per seizoen counts them. */
function cleanSheetsOf(facts: PlayerSeasonFacts): Found<null>[] {
  const seasons = new Set(seasonsOfHim(facts))

  return facts.appearances
    .filter((appearance) => seasons.has(appearance.season))
    .filter((appearance) => playedWholeMatch(appearance) && appearance.goalsAgainst === 0)
    .map(({ match }) => ({ event: null, match }))
}

const competitionsOfList = (facts: PlayerSeasonFacts, kind: Exclude<ListKind, 'goals'>): Competition[] =>
  (kind === 'assists' ? assistsOf(facts) : kind === 'cards' ? cardsOf(facts) : cleanSheetsOf(facts)).map(
    ({ match }) => match.competition,
  )

/**
 * Whether he has the page of a kind: at least one case of it that we know of, and clean sheets
 * only for a goalkeeper and a defender.
 */
export function hasList(facts: PlayerSeasonFacts, line: PlayerPosition | undefined, kind: ListKind): boolean {
  if (kind === 'goals') {
    return hasGoalsPage(facts)
  }

  return (kind !== 'cleanSheets' || keepsCleanSheets(line)) && competitionsOfList(facts, kind).length > 0
}

/** The choices of the switch of a list: `all` and the competitions with a case of it. */
export function listCompetitionOptions(facts: PlayerSeasonFacts, kind: ListKind): CompetitionChoice[] {
  if (kind === 'goals') {
    return goalCompetitionOptions(facts)
  }

  const competitions = competitionsOfList(facts, kind)

  return optionsOf(
    (['league', 'playoffs', 'cup', 'europe'] as const).filter((choice) =>
      competitions.some((competition) => countsFor(competition, choice)),
    ),
  )
}

/**
 * Whether we may miss an assist of a season: a season with a played match in the choice of
 * which the assists are not known well enough (`assistsKnownInSeason`).
 */
function missingAssists(facts: PlayerSeasonFacts, season: string, choice: CompetitionChoice) {
  const only = competitionMembers(choice)

  return coverage(facts, season, only).played > 0 && !assistsKnownInSeason(facts, season, only)
}

/** Whether we don't know everything of the cards or line-ups of a season in the choice. */
function missingReports(facts: PlayerSeasonFacts, season: string, choice: CompetitionChoice) {
  const { complete, played } = coverage(facts, season, competitionMembers(choice))

  return played > 0 && !complete
}

/**
 * The seasons of a list, the newest first: a season with a case of his, and a season of which
 * we don't know everything, also without one.
 */
function seasonsOfList<Event>(
  facts: PlayerSeasonFacts,
  choice: CompetitionChoice,
  found: readonly Found<Event>[],
  incomplete: (season: string) => boolean,
  sort?: (first: Event, second: Event) => number,
  countOf: (event: Event) => number = () => 1,
): PlayerListSeason<Event>[] {
  const chosen = found.filter(({ match }) => countsFor(match.competition, choice))

  return seasonsOfHim(facts).flatMap((season) => {
    const ofSeason = chosen.filter(({ match }) => match.season === season)
    const missing = incomplete(season)

    return ofSeason.length === 0 && !missing
      ? []
      : [
          {
            count: ofSeason.reduce((total, { event }) => total + countOf(event), 0),
            incomplete: missing,
            matches: byMatch(ofSeason, sort),
            season,
          },
        ]
  })
}

export const assistSeasonsOf = (facts: PlayerSeasonFacts, choice: CompetitionChoice = 'all') =>
  seasonsOfList(facts, choice, assistsOf(facts), (season) => missingAssists(facts, season, choice), byClock)

export const cardSeasonsOf = (facts: PlayerSeasonFacts, choice: CompetitionChoice = 'all') =>
  seasonsOfList(facts, choice, cardsOf(facts), (season) => missingReports(facts, season, choice), byClock, cardsOfLine)

export const cleanSheetSeasonsOf = (facts: PlayerSeasonFacts, choice: CompetitionChoice = 'all') =>
  seasonsOfList(facts, choice, cleanSheetsOf(facts), (season) => missingReports(facts, season, choice))

/**
 * How many cases a list has with a choice, as its page shows them: a choice the list does not
 * offer shows everything there.
 */
export function listCount(facts: PlayerSeasonFacts, kind: ListKind, choice: CompetitionChoice): number {
  const chosen = listCompetitionOptions(facts, kind).includes(choice) ? choice : 'all'
  const seasonsOf = {
    assists: assistSeasonsOf,
    cards: cardSeasonsOf,
    cleanSheets: cleanSheetSeasonsOf,
    goals: goalSeasonsOf,
  }

  return seasonsOf[kind](facts, chosen).reduce((total, season) => total + season.count, 0)
}

const links = {
  assists: { address: playerAssistsListAddress, label: 'Alle assists' },
  cards: { address: playerCardsListAddress, label: 'Alle kaarten' },
  cleanSheets: { address: playerCleanSheetsListAddress, label: 'Alle keren de nul' },
  goals: { address: playerGoalsListAddress, label: 'Alle doelpunten' },
}

/**
 * The links under Per seizoen to the lists a player has, in the order of the switch, with the
 * competition that the page shows.
 */
export function playerListLinks(
  facts: PlayerSeasonFacts,
  line: PlayerPosition | undefined,
  slug: string,
  choice: CompetitionChoice,
) {
  return listKinds
    .filter((kind) => hasList(facts, line, kind))
    .map((kind) => ({ href: `${links[kind].address(slug)}${competitionQuery(choice)}`, label: links[kind].label }))
}
