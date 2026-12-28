import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { cardPageOfSeason, seasonOf } from '@fansite/db/season'
import { Heading, Link, Page, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound, permanentRedirect } from 'next/navigation'

import {
  type CompetitionChoice,
  competitionMembers,
  competitionParam,
  competitionQuery,
  leagueLabel,
  parseCompetition,
} from '#src/competition'
import { CompetitionLinks } from '#src/CompetitionSwitch'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { seasonPageMetadata } from '#src/metadata'
import {
  playerAssistsListAddress,
  playerCardsListAddress,
  playerCleanSheetsListAddress,
  playerGoalsListAddress,
} from '#src/player-address'
import { goalSeasonsOf, type PlayerListSeason } from '#src/player-goal-list'
import {
  assistSeasonsOf,
  cardSeasonsOf,
  cleanSheetSeasonsOf,
  hasList,
  listCompetitionOptions,
  listCount,
  type ListedCard,
  type ListKind,
  listKinds,
} from '#src/player-lists'
import { loadPlayerPage, playerAddress } from '#src/player-page'
import { loadPlayerSeasonFacts, type PlayerSeasonFacts, playerSeasonsOf } from '#src/player-seasons'
import { PlayerEventLine, PlayerGoalLine } from '#src/PlayerGoalLine'
import { PlayerMatchSeasons, seasonArea } from '#src/PlayerMatchSeasons'
import { playerSeasonsCardId } from '#src/PlayerSeasonsCard'
import { unknownCardsNote } from '#src/report-figures'
import { playerGoalsPath, playerPlayingTimePath, playersPath, type SearchParams } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { SwitchLinks } from '#src/SwitchLinks'
import { withBranch } from '#src/title'

import { readMatchAddresses, readPlayerCredit, readSeasonsWithPage } from './player-page'

/** The line under the list of a season in which not every goal of ours has its maker. */
export const unknownScorersNote = 'Niet van elke wedstrijd van dit seizoen kennen we de doelpuntenmakers.'

/** The line at the foot of the page of his goals. */
export const leftOutNote = 'Eigen doelpunten en doelpunten tegen ons tellen niet mee.'

/** The lines of the other lists (#2526). */
export const unknownAssistsNote = 'Niet van elk doelpunt van dit seizoen weten we wie de assist gaf.'
export { unknownCardsNote }
export const unknownLineUpsNote = 'Niet van elke wedstrijd van dit seizoen kennen we de opstellingen.'

const cardIcons = {
  geel: { icon: 'yellowCard', label: 'Gele kaart' },
  'geel-rood': { icon: 'yellowRedCard', label: 'Gele en rode kaart' },
  rood: { icon: 'redCard', label: 'Rode kaart' },
} as const

/** What a season has, such as `7 doelpunten`. */
const amountOf = (one: string, more: string) => (count: number) => `${formatNumber(count)} ${count === 1 ? one : more}`

/** The seasons of a list and what stands under each of its matches, as one. */
function listWith<Event>(seasons: PlayerListSeason<Event>[], events: (done: readonly Event[]) => ReactNode) {
  return {
    cards: (props: Omit<Parameters<typeof PlayerMatchSeasons<Event>>[0], 'events' | 'seasons'>) => (
      <PlayerMatchSeasons {...props} events={events} seasons={seasons} />
    ),
    seasons,
  }
}

/** The theme page that a season heading links to, and what a screen reader hears before it. */
const goalsSubject = { path: playerGoalsPath, prefix: 'Doelpunten van' } as const
const timeSubject = { path: playerPlayingTimePath, prefix: 'Speeltijd van' } as const

/** What differs between the four pages. */
const lists = {
  assists: {
    address: playerAssistsListAddress,
    amount: amountOf('assist', 'assists'),
    description: (name: string) => `De assists van ${name} voor sc Heerenveen, per seizoen en per wedstrijd.`,
    heading: 'Assists van',
    listName: 'De assists van',
    missing: unknownAssistsNote,
    read: (facts: PlayerSeasonFacts, choice: CompetitionChoice) =>
      listWith(assistSeasonsOf(facts, choice), (done) => (
        <PlayerEventLine events={done.map((assist) => ({ ...assist, icon: 'assists', label: 'Assist' }))} />
      )),
    subject: goalsSubject,
    switchLabel: 'Assists',
  },
  cards: {
    address: playerCardsListAddress,
    amount: amountOf('kaart', 'kaarten'),
    description: (name: string) => `De kaarten van ${name} bij sc Heerenveen, per seizoen en per wedstrijd.`,
    heading: 'Kaarten van',
    listName: 'De kaarten van',
    missing: unknownCardsNote,
    read: (facts: PlayerSeasonFacts, choice: CompetitionChoice) =>
      listWith(cardSeasonsOf(facts, choice), (done: readonly ListedCard[]) => (
        <PlayerEventLine
          events={done.map(({ kind, minute, stoppage }) => ({ ...cardIcons[kind], minute, stoppage }))}
        />
      )),
    subject: timeSubject,
    switchLabel: 'Kaarten',
  },
  cleanSheets: {
    address: playerCleanSheetsListAddress,
    amount: amountOf('keer', 'keer'),
    description: (name: string) => `De wedstrijden waarin ${name} de nul hield voor sc Heerenveen, per seizoen.`,
    heading: 'Keer de nul van',
    listName: 'Keer de nul van',
    missing: unknownLineUpsNote,
    read: (facts: PlayerSeasonFacts, choice: CompetitionChoice) =>
      listWith(cleanSheetSeasonsOf(facts, choice), () => null),
    subject: timeSubject,
    switchLabel: 'De nul',
  },
  goals: {
    address: playerGoalsListAddress,
    amount: amountOf('doelpunt', 'doelpunten'),
    description: (name: string) => `De doelpunten van ${name} voor sc Heerenveen, per seizoen en per wedstrijd.`,
    heading: 'Doelpunten van',
    listName: 'De doelpunten van',
    missing: unknownScorersNote,
    read: (facts: PlayerSeasonFacts, choice: CompetitionChoice) =>
      listWith(goalSeasonsOf(facts, choice), (done) => <PlayerGoalLine goals={done} />),
    subject: goalsSubject,
    switchLabel: 'Doelpunten',
  },
}

/**
 * The player and the list of the address, or how it ends: not found, moved or a failed reading.
 * The form Help mee reads it too, to know whether the address is a page.
 */
export async function loadList(kind: ListKind, slug: string) {
  const loaded = await loadPlayerPage(slug)

  if (loaded.kind !== 'found') {
    return loaded
  }

  let facts: PlayerSeasonFacts

  try {
    facts = await loadPlayerSeasonFacts(loaded.page.personId)
  } catch (error) {
    console.error(`Could not read the list of a player for ${lists[kind].address(slug)}: ${reasonOf(error)}`)

    return { kind: 'error' as const, reason: reasonOf(error) }
  }

  return hasList(facts, loaded.page.line, kind)
    ? { facts, kind: 'found' as const, page: loaded.page }
    : { kind: 'unknown' as const }
}

export async function playerListMetadata(kind: ListKind, slug: string): Promise<Metadata> {
  const loaded = await loadList(kind, slug)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }
  if (loaded.kind !== 'found') {
    return {}
  }

  const { name, slug: current } = loaded.page
  const list = lists[kind]

  return seasonPageMetadata(playersPath, list.address(current), {
    description: list.description(name),
    title: `${list.heading} ${name} – Spelers`,
  })
}

/**
 * A page with the list of one kind of a player, per season and per match (#2525, #2526). It
 * works without JavaScript. A player without a known case has no such page, and an old address
 * leads to the address of now.
 */
export async function PlayerListPageView({
  kind,
  searchParams,
  slug,
}: {
  kind: ListKind
  searchParams: Promise<SearchParams>
  slug: string
}) {
  const query = (await searchParams)[competitionParam]
  // An unknown choice counts as everything.
  const asked = parseCompetition(query) ?? 'all'
  const list = lists[kind]
  const loaded = await loadList(kind, slug)

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'moved') {
    permanentRedirect(`${list.address(loaded.slug)}${competitionQuery(asked)}`)
  }
  if (loaded.kind === 'error') {
    return <ServerError retryHref={list.address(slug)} />
  }

  const { facts, page } = loaded
  const address = list.address(page.slug)
  const options = listCompetitionOptions(facts, kind)
  const chosen = options.includes(asked) ? asked : 'all'
  const { cards, seasons } = list.read(facts, chosen)
  // The matches of each season, counted as "Per seizoen" on his page counts them.
  const played = new Map(
    playerSeasonsOf(facts, competitionMembers(chosen)).map((season) => [season.season, season.played]),
  )
  const addresses = await readMatchAddresses(seasons.filter(({ matches }) => matches.length > 0).map((s) => s.season))
  // The seasons of which the list shows a card of a season page, for the credit (#2729).
  const shown = new Set(seasons.filter(({ matches }) => matches.length > 0).map(({ season }) => season))
  const cardArticles =
    kind === 'cards'
      ? [...new Set((facts.unreportedCards ?? []).map(({ match }) => match.season))]
          .filter((season) => shown.has(season))
          .sort()
          .flatMap((season) => {
            const source = cardPageOfSeason(season)

            return source === undefined ? [] : [{ ...source, season }]
          })
      : []
  const credit = await readPlayerCredit(page, undefined, facts.fromStatsApi === true, undefined, cardArticles)
  const seasonLink = {
    href: subjectSeasonHref({
      competition: chosen,
      current: seasonOf(new Date()),
      path: list.subject.path,
      seasons: await readSeasonsWithPage(address),
    }),
    prefix: list.subject.prefix,
  }
  const seasonAreas = seasons.map((_, index) => seasonArea(index))
  const areas = ['back', 'head', 'toolbar', ...seasonAreas, ...(kind === 'goals' ? ['note'] : []), 'credit']
  const competitions = [
    ...facts.goals.map(({ competition }) => competition),
    ...facts.appearances.map(({ match }) => match.competition),
    ...(facts.unreportedCards ?? []).map(({ match }) => match.competition),
  ]

  return (
    <Page.Main areas={{ narrow: areas, wide: areas.map((area) => `${area} ${area}`) }}>
      <Page.Back>
        <Text>
          <Link
            href={`${playerAddress(page.slug)}${competitionQuery(chosen)}#${playerSeasonsCardId}`}
            icon="arrow-left"
          >
            {page.name}
          </Link>
        </Text>
      </Page.Back>
      <Page.Cell area="head">
        <Heading level={1}>
          {`${list.heading} `}
          {page.name}
        </Heading>
      </Page.Cell>
      <Page.Toolbar>
        <SwitchLinks
          label="Welke lijst"
          options={listKinds
            .filter((other) => hasList(facts, page.line, other))
            .map((other) => ({
              href: `${lists[other].address(page.slug)}${competitionQuery(chosen)}`,
              label: `${lists[other].switchLabel} ${formatNumber(listCount(facts, other, chosen))}`,
              value: other,
            }))}
          size="small"
          value={kind}
        />
        <CompetitionLinks address={address} competition={chosen} league={leagueLabel(competitions)} options={options} />
      </Page.Toolbar>
      {cards({
        amount: list.amount,
        matchHref: ({ competition, round, season }) => addresses.get(season)?.get(`${competition}|${round}`),
        missing: list.missing,
        name: `${list.listName} ${page.name}`,
        nothing: list.missing,
        oldestFirst: page.inSquadNow !== true,
        played: (season) => played.get(season),
        seasonLink,
        withoutReport: ({ competition, round, season }) =>
          addresses.get(season)?.withoutReport?.has(`${competition}|${round}`) === true,
      })}
      {kind === 'goals' ? (
        <Page.Cell area="note">
          <Text appearance="meta">{leftOutNote}</Text>
        </Page.Cell>
      ) : null}
      <Page.Cell area="credit">{credit}</Page.Cell>
    </Page.Main>
  )
}
