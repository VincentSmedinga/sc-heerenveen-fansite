import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { seasonOf } from '@fansite/db/season'
import { CardLink, Heading, Page } from '@fansite/design-system'
import { cache } from 'react'

import { playerFeatsOf, playerRecordsOf } from '#src/all-time-players'
import { type CompetitionChoice, competitionParam, competitionQuery, parseCompetition } from '#src/competition'
import { CompetitionSwitch } from '#src/CompetitionSwitch'
import { DataLine, missingData } from '#src/DataLine'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import {
  choiceFor,
  getAllTimeMatches,
  getEditedMatches,
  getMatchSeasons,
  getMatchSource,
  getPersonSeasons,
  getPersonSeasonSources,
  getPersonTraits,
  getSquadCompleteness,
  getSquadPeople,
} from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages, getSquadSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import { listText } from '#src/player-career'
import { loyaltyOf, opponentRecordsOf, playerStreaksOf, positionRecordsOf } from '#src/player-career-records'
import { readBirthDates, readRecordHrefs } from '#src/player-goal-data'
import { playerGoalsOf } from '#src/player-goals'
import { getEveryPlayerFacts } from '#src/player-seasons'
import {
  PlayerAgeCard,
  playerAgeCard,
  PlayerExtremesCard,
  playerExtremesCard,
  PlayerLoyaltyCard,
  playerLoyaltyCard,
  PlayerOpponentsCard,
  playerOpponentsCard,
  PlayerPositionsCard,
  playerPositionsCard,
  PlayerSpeedCard,
  playerSpeedCard,
  PlayerStreaksCard,
  playerStreaksCard,
} from '#src/PlayerRecordsCards'
import { playerGoalsPath, playerRecordsPath, recordsPath, type SearchParams } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { incompleteSquadsSentence, squadAgeOf } from '#src/squad-age'
import { ThemeNotice, ThemePage } from '#src/ThemePage'
import { withBranch } from '#src/title'

/**
 * What the page reads, or that it went wrong. A page that throws gets an empty page with a 500
 * from Next.js, so the page catches the error and shows the error page itself, in the HTML.
 */
const loadRecords = cache(async () => {
  try {
    const [matches, seasons, pages, squadPages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getMatchSeasons(),
      getSourcePages(),
      getSquadSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])
    const [facts, people, seasonsOfPerson, traits, squadRows, completeness] = await Promise.all([
      getEveryPlayerFacts(),
      getSquadPeople(),
      getPersonSeasons(),
      getPersonTraits(),
      getPersonSeasonSources(),
      getSquadCompleteness(),
    ])
    const persons = { people, seasonsOfPerson, traits }
    const squads = incompleteSquadsSentence(squadAgeOf(squadRows, new Map(), completeness).seasons)

    return {
      edited,
      facts,
      kind: 'found',
      matches,
      pages,
      persons,
      seasons,
      source,
      squadPages,
      squads,
      wikidata: squadRows.some((row) => row.source === 'wikidata'),
    } as const
  } catch (error) {
    console.error(`Could not read the matches for ${playerRecordsPath}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

/** The title, description and canonical address of Records of Spelers. */
export async function playerRecordsMetadata(): Promise<Metadata> {
  const loaded = await loadRecords()

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  return loaded.kind === 'error'
    ? { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
    : pageMetadata(playerRecordsPath, 'Records van spelers sinds 1990/91')
}

/**
 * Records of Spelers, `/spelers/records`: the records of the players since 1990/91, a card per
 * subject, with the switch between the competitions as its one choice, without a season
 * picker, key figures or a line under the heading. A value of `?competitie=` that is not
 * known, or given twice, is the page "niet gevonden".
 */
export async function PlayerRecordsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return contentPage(await readPlayerRecordsPage(parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Records of Spelers (see `cardShortcuts`). */
export const playerRecordsShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readPlayerRecordsPage(parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `PlayerRecordsPage`, read once per request. */
const readPlayerRecordsPage = cache(async (chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  if (chosen === undefined) {
    return undefined
  }

  const loaded = await loadRecords()

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={playerRecordsPath} />)
  }

  const { edited, facts, matches, pages, persons, seasons, source, squadPages, squads, wikidata } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <CompetitionSwitch address={playerRecordsPath} competition={competition} matches={matches} />

  if (playerGoalsOf(matches, 'all').played === 0) {
    return withoutCards(
      <ThemePage choices={choices} notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>} theme="Records" />,
    )
  }

  const records = playerRecordsOf(matches, competition, await readBirthDates(playerRecordsPath))
  const feats = playerFeatsOf(matches, competition)
  const inMatches = [feats.mostInMatch, feats.hattrick, feats.latest].flatMap((feat) => feat?.entries ?? [])
  const recordHrefs = await readRecordHrefs(
    playerRecordsPath,
    records,
    inMatches.flatMap(({ match }) => (match === undefined ? [] : [{ match }])),
  )
  const seasonHref = subjectSeasonHref({ competition, current: seasonOf(new Date()), path: playerGoalsPath, seasons })
  const { known, played } = playerGoalsOf(matches, competition)
  const streaks = playerStreaksOf(matches, facts, competition, persons)
  const loyalty = loyaltyOf(facts, competition, persons)
  const positions = positionRecordsOf(matches, competition, persons)
  const opponents = opponentRecordsOf(matches, facts, competition)
  const main = pageCards(
    pageCard(
      playerExtremesCard.id,
      playerExtremesCard.name,
      PlayerExtremesCard({ competition, feats, matches, recordHrefs, records, seasonHref }),
    ),
    pageCard(playerSpeedCard.id, playerSpeedCard.name, PlayerSpeedCard({ feats, matches, recordHrefs, records })),
    pageCard(playerStreaksCard.id, playerStreaksCard.name, PlayerStreaksCard({ matches, streaks })),
  )
  const side = pageCards(
    pageCard(playerAgeCard.id, playerAgeCard.name, PlayerAgeCard({ matches, recordHrefs, records })),
    pageCard(
      playerLoyaltyCard.id,
      playerLoyaltyCard.name,
      PlayerLoyaltyCard({ competition, lineUps: streaks.lineUps, loyalty, matches, squads }),
    ),
    pageCard(
      playerPositionsCard.id,
      playerPositionsCard.name,
      PlayerPositionsCard({ competition, matches, positions }),
    ),
    pageCard(playerOpponentsCard.id, playerOpponentsCard.name, PlayerOpponentsCard({ matches, opponents })),
  )
  // On a phone the cards take turns between the columns: Uitschieters, then Leeftijd, then
  // the rest of the wide column and then the rest of the narrow one. The groups go by card,
  // so a card that is not there moves no other card up.
  const isFirst = ({ id }: { id: string }) => id === playerExtremesCard.id
  const isBeside = ({ id }: { id: string }) => id === playerAgeCard.id
  const groups = {
    besides: side.filter((card) => !isBeside(card)),
    // eslint-disable-next-line perfectionist/sort-objects -- The order of the source.
    beside: side.filter(isBeside),
    first: main.filter(isFirst),
    more: main.filter((card) => !isFirst(card)),
  }
  const cards = [...groups.first, ...groups.beside, ...groups.more, ...groups.besides]
  const under = (
    <>
      {cards.length === 0 ? <ThemeNotice>We hebben nog geen doelpuntenmakers.</ThemeNotice> : null}
      <DataLine missing={[missingData(known, played, 'de doelpuntenmakers')]} />
      <CardLink href={`${recordsPath}${competitionQuery(competition)}`}>Naar de records van wedstrijden</CardLink>
      <OpponentsCredit
        edited={edited}
        fromStatsApi={facts.fromStatsApi}
        pages={pages}
        seasons={seasons}
        source={source}
        squad={{ pages: squadPages, seasons: squadPages.map((page) => page.season) }}
        wikidata={wikidata}
      />
    </>
  )

  return { cards, page: <Layout choices={choices} groups={groups} under={under} /> }
})

/** The areas of the groups of cards, in the order of the source. */
const groupAreas = ['first', 'beside', 'more', 'besides'] as const

/**
 * The layout of a theme page (see ThemePage) in which the cards of the two columns take turns
 * on a phone, so the source order is the order on a phone and of the keyboard. On a wide screen
 * `first` and `beside` stand next to each other, and `more` and `besides` under them, each a
 * stack of its own. A group of more than one card is a section named after its cards. A group
 * of one card is a cell, as the card already has that name.
 */
function Layout({
  choices,
  groups,
  under,
}: {
  choices: ReactNode
  groups: Record<(typeof groupAreas)[number], ReturnType<typeof pageCards>>
  under: ReactNode
}) {
  const shown = groupAreas.filter((area) => groups[area].length > 0)
  const has = (area: (typeof groupAreas)[number]) => groups[area].length > 0
  const row = (wide: (typeof groupAreas)[number], narrow: (typeof groupAreas)[number]) =>
    has(wide) || has(narrow) ? [`${has(wide) ? wide : '.'} ${has(narrow) ? narrow : '.'}`] : []
  const areas = {
    narrow: ['head', 'toolbar', ...shown, 'credit'],
    wide: ['head toolbar', ...row('first', 'beside'), ...row('more', 'besides'), 'credit credit'],
  }

  return (
    <Page.Main areas={areas} columns="side">
      <Page.Cell area="head">
        <Heading level={1}>Records</Heading>
        <FailedPartNotice />
      </Page.Cell>
      <Page.Toolbar>{choices}</Page.Toolbar>
      {shown.map((area) =>
        groups[area].length > 1 ? (
          <Page.Section area={area} aria-label={listText(groups[area].map(({ label }) => label))} key={area}>
            {cardNodes(groups[area])}
          </Page.Section>
        ) : (
          <Page.Cell area={area} key={area}>
            {cardNodes(groups[area])}
          </Page.Cell>
        ),
      )}
      <Page.Cell area="credit">{under}</Page.Cell>
    </Page.Main>
  )
}
