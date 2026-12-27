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
import { choiceFor, getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource } from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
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
import { readBirthDates, readReportHrefs } from '#src/player-goal-data'
import { playerGoalsOf } from '#src/player-goals'
import {
  PlayerAgeCard,
  playerAgeCard,
  PlayerExtremesCard,
  playerExtremesCard,
  PlayerSpeedCard,
  playerSpeedCard,
} from '#src/PlayerRecordsCards'
import { playerGoalsPath, playerRecordsPath, recordsPath, type SearchParams } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { ThemeNotice, ThemePage } from '#src/ThemePage'
import { withBranch } from '#src/title'

/**
 * What the page reads, or that it went wrong. A page that throws gets an empty page with a 500
 * from Next.js, so the page catches the error and shows the error page itself, in the HTML.
 */
const loadRecords = cache(async () => {
  try {
    const [matches, seasons, pages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, kind: 'found', matches, pages, seasons, source } as const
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

  const { edited, matches, pages, seasons, source } = loaded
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
  const reportHrefs = await readReportHrefs(
    playerRecordsPath,
    records,
    inMatches.flatMap(({ match }) => (match === undefined ? [] : [{ match }])),
  )
  const seasonHref = subjectSeasonHref({ competition, current: seasonOf(new Date()), path: playerGoalsPath, seasons })
  const { known, played } = playerGoalsOf(matches, competition)
  const main = pageCards(
    pageCard(
      playerExtremesCard.id,
      playerExtremesCard.name,
      PlayerExtremesCard({ competition, feats, matches, records, reportHrefs, seasonHref }),
    ),
    pageCard(playerSpeedCard.id, playerSpeedCard.name, PlayerSpeedCard({ feats, matches, records, reportHrefs })),
  )
  const side = pageCards(
    pageCard(playerAgeCard.id, playerAgeCard.name, PlayerAgeCard({ matches, records, reportHrefs })),
  )
  // On a phone the cards take turns between the columns: the first of the wide column, then the
  // narrow one, then the rest of the wide one.
  const cards = [...main.slice(0, 1), ...side, ...main.slice(1)]
  const under = (
    <>
      {cards.length === 0 ? <ThemeNotice>We hebben nog geen doelpuntenmakers.</ThemeNotice> : null}
      <DataLine missing={[missingData(known, played, 'de doelpunten')]} />
      <CardLink href={`${recordsPath}${competitionQuery(competition)}`}>Naar de records van wedstrijden</CardLink>
      <OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />
    </>
  )

  return { cards, page: <Layout cards={cards} choices={choices} columns={{ main, side }} under={under} /> }
})

/**
 * The layout of a theme page (see ThemePage) in which the cards of the two columns take turns
 * on a phone: each card is a cell of its own, so the source order is the order on a phone and
 * of the keyboard. On a wide screen the cards of `main` stand in the wide column, and the one
 * of `side` beside them.
 */
function Layout({
  cards,
  choices,
  columns: { main, side },
  under,
}: {
  cards: ReturnType<typeof pageCards>
  choices: ReactNode
  columns: { main: ReturnType<typeof pageCards>; side: ReturnType<typeof pageCards> }
  under: ReactNode
}) {
  const [beside] = side
  const rows =
    main.length === 0
      ? side.map(({ id }) => `${id} .`)
      : main.map(({ id }) => `${id} ${beside === undefined ? '.' : beside.id}`)
  const areas = {
    narrow: ['head', 'toolbar', ...cards.map(({ id }) => id), 'credit'],
    wide: ['head toolbar', ...rows, 'credit credit'],
  }

  return (
    <Page.Main areas={areas} columns="side">
      <Page.Cell area="head">
        <Heading level={1}>Records</Heading>
      </Page.Cell>
      <Page.Toolbar>{choices}</Page.Toolbar>
      {cards.map((card) => (
        <Page.Cell area={card.id} key={card.id}>
          {cardNodes([card])}
        </Page.Cell>
      ))}
      <Page.Cell area="credit">{under}</Page.Cell>
    </Page.Main>
  )
}
