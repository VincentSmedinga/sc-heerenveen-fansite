import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { seasonOf } from '@fansite/db/season'
import {
  Card,
  DataTable,
  Heading,
  Link,
  Page,
  PlayerName,
  SeasonPicker,
  tableLegend,
  Text,
} from '@fansite/design-system'
import { notFound } from 'next/navigation'

import {
  allPlayersCardId,
  allPlayersCardLinks,
  allPlayersGroups,
  allPlayersPickerId,
  cardOfSort,
  goalsAndCardsTable,
  legendColumns,
  missingSentences,
  playerColumn,
  rowsOf,
  sortFieldsOf,
  startingOrder,
  tableColumnsOf,
  tableSortFields,
} from '#src/all-players-table'
import { cardPagesOf } from '#src/card-pages'
import {
  type CompetitionChoice,
  competitionFields,
  competitionQuery,
  competitionWords,
  parseCompetition,
} from '#src/competition'
import { CompetitionSwitch } from '#src/CompetitionSwitch'
import { DataLine, missingData } from '#src/DataLine'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { seasonSourceOf, sourceName, sourceOf } from '#src/match-sources'
import { choiceFor, getRecordSeasons, homeAwayOf, scorersCoverage } from '#src/matches'
import { SourceCredit } from '#src/MatchViews'
import { pageMetadata, seasonPageMetadata } from '#src/metadata'
import { logFailedPart } from '#src/part-failure'
import { basedOnSentence } from '#src/player-goals'
import { seasonFigureTable } from '#src/player-season-figures'
import { playersWithoutMatches } from '#src/players-without-matches'
import { loadSeasonRoster } from '#src/players-without-matches-data'
import { PlayersWithoutMatches } from '#src/PlayersWithoutMatches'
import { cardsPartly, listedPlayers, unknownCardsNote, unknownMinutesNote } from '#src/record-figures'
import { noAssistListSentence } from '#src/RecordFiguresCards'
import {
  allPlayersAddress,
  allPlayersPath,
  loadSeasonPage,
  pickerPathOf,
  playerGoalsPath,
  playerPlayingTimePath,
  type SearchParams,
} from '#src/season-page'
import { partlyLineUpSentences, playersWithoutLineUps, type SeasonPlayerRow, withEveryGoal } from '#src/season-players'
import { getSeasonRecordFigures, seasonHasRecords } from '#src/season-record-figures'
import { seasonAddress, seasonChoices, seasonSlug } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'
import { NoMatchesYet, ThemeNotice } from '#src/ThemePage'

import { noRecordLinks } from './playing-time-page'

const title = 'Alle spelers, alle cijfers'

/** The card the link back goes to; without an anchor when the page has no card to go to. */
type BackCard = { anchor?: string; page: 'goals' | 'playingTime' }

/** The title, description and canonical address of the page of all players of a season. */
export async function allPlayersMetadata(season: string): Promise<Metadata> {
  const loaded = await loadSeasonPage(season, allPlayersPath)

  if (loaded.kind === 'error') {
    return errorMetadata()
  }

  const current = seasonOf(new Date())
  const pageTitle = `${title} ${season}`
  const data = loaded.kind === 'found' ? loaded.data : undefined
  const source = `met de bron erbij: ${sourceName(seasonSourceOf(data))}.`

  // A season without a line-up has goals and cards alone, so it promises no more (#2824).
  if (data !== undefined && homeAwayOf(data.matches, 'all').total.played > 0 && !(await seasonHasRecords(season))) {
    return seasonPageMetadata(allPlayersPath, allPlayersAddress(season, current), {
      description: `De spelers van sc Heerenveen in ${season} met een doelpunt of een kaart, ${source}`,
      title: pageTitle,
    })
  }

  return season === current
    ? pageMetadata(allPlayersPath, pageTitle)
    : seasonPageMetadata(allPlayersPath, allPlayersAddress(season, current), {
        description: `Alle spelers van sc Heerenveen in ${season} in één tabel, met hun wedstrijden, minuten, wissels, doelpunten, assists en kaarten, uit de wedstrijdgegevens, ${source}`,
        title: pageTitle,
      })
}

/**
 * The page of all players of a season with all their figures (#2309), a child of Speeltijd:
 * `/spelers/speeltijd/alle-spelers` for the current season and
 * `/spelers/speeltijd/2025-26/alle-spelers` for another. It has no item in the bar of Spelers.
 * Under the link back to the card that leads here (see `cardOfSort`) stand the heading, the
 * choices of season (without all seasons) and competition, and one card with the table of
 * #2306, the fifteen figures of #2308 of everybody who played, and under it who did not play
 * (#2606). With line-ups of only some matches the goals and cards count every match, and who
 * has none but a goal or a card has a row of dashes (#2834, see `withEveryGoal`). The table
 * starts on the minutes, the most first, or on the column of `?sorteer=`
 * (see `startingOrder`), which a link from a card gives. A choice without any line-up has the
 * goals and the cards of whoever has one instead (#2824, see `GoalsAndCards`). A season without
 * records and without those, one without a played match, a season that we have no matches of
 * and a `?competitie=` that is not known or is given twice do what Speeltijd does.
 */
export async function AllPlayersPage({
  searchParams,
  season,
}: {
  searchParams: Promise<SearchParams>
  season: string
}) {
  const { competitie, richting, sorteer } = await searchParams
  const chosen = parseCompetition(competitie)
  const loaded = await loadSeasonPage(season, allPlayersPath)

  if (chosen === undefined || loaded.kind === 'unknown') {
    notFound()
  }

  const now = seasonOf(new Date())
  const retry = <ServerError retryHref={allPlayersAddress(season, now)} />

  if (loaded.kind === 'error') {
    return retry
  }

  const { data, seasons } = loaded
  // A page without a table that can sort keeps the order of the address for the next season.
  const keptSort = sortFieldsOf(sorteer, richting)
  const layout = (
    competition: typeof chosen,
    children: ReactNode,
    {
      assistList = false,
      card = cardOfSort(sorteer),
      credit,
      sort = keptSort,
    }: { assistList?: boolean; card?: BackCard; credit?: ReactNode; sort?: Record<string, string> } = {},
  ) => (
    <AllPlayersLayout
      back={backTo(card, season, now, competition, assistList)}
      competition={competition}
      credit={credit}
      matches={data.matches}
      season={season}
      seasons={seasons}
      sort={sort}
    >
      {children}
    </AllPlayersLayout>
  )

  if (homeAwayOf(data.matches, 'all').total.played === 0) {
    return layout(
      chosen,
      <NoMatchesYet
        allSeasons={false}
        competition={chosen}
        path={playerPlayingTimePath}
        season={season}
        seasons={seasons}
        theme="Speeltijd"
      />,
    )
  }

  const competition = choiceFor(data.matches, chosen)
  const figures = await loadFigures(season, competition)
  const whole = competition === 'all' ? figures : await loadFigures(season, 'all')

  if (figures === undefined || whole === undefined) {
    return retry
  }

  const credit = (
    <SourceCredit
      edited={data.edited}
      extraPages={
        figures.unrecorded === undefined || figures.unrecorded.fromRecordsOnly === true ? [] : cardPagesOf([season])
      }
      fromStatsApi={figures.fromStatsApi === true}
      pages={data.pages}
      season={data.season}
      source={sourceOf(data.matches)}
    />
  )
  const lineless = figures.known === 0 ? playersWithoutLineUps(data.matches, figures.players, competition) : undefined

  if (lineless !== undefined && lineless.rows.length > 0) {
    const coverage = scorersCoverage(data.matches, competition)
    const competitions = data.matches.map((match) => match.competition)

    return layout(
      competition,
      <Card as="div">
        <GoalsAndCards
          caption={`De spelers van sc Heerenveen in het seizoen ${season} met een doelpunt of een kaart, in ${competitionWords(competition, competitions)}`}
          cards={lineless.cards}
          direction={richting}
          players={lineless.rows}
          sort={sorteer}
        />
        <DataLine
          missing={[
            'Van deze wedstrijden hebben we geen opstellingen.',
            missingData(coverage.known, coverage.played, 'de doelpuntenmakers'),
            cardsPartly(figures) ? unknownCardsNote : undefined,
          ]}
        />
      </Card>,
      {
        // Speeltijd has the card Kaarten with cards alone, and no card without a record.
        card:
          figures.seasonHasRecords && sorteer !== allPlayersCardLinks.cards.slug
            ? { anchor: allPlayersCardId, page: 'playingTime' }
            : figures.seasonHasRecords || figures.unrecorded !== undefined
              ? allPlayersCardLinks.cards
              : { page: 'playingTime' },
        credit,
        // A table with fewer than two rows does not sort, so it gives the picker nothing.
        sort: lineless.rows.length < 2 ? keptSort : {},
      },
    )
  }

  if (!figures.seasonHasRecords && figures.unrecorded === undefined) {
    const recordSeasons = await loadRecordSeasons()

    return layout(
      competition,
      <ThemeNotice links={noRecordLinks(season, competitionQuery(competition), recordSeasons?.at(-1))}>
        {`Van ${season} hebben we geen opstellingen, minuten of assists.`}
      </ThemeNotice>,
      // Speeltijd has no cards then.
      { card: { page: 'playingTime' } },
    )
  }

  const counted = withEveryGoal(figures, data.matches, competition)
  // Everybody with a row, and who got a card in a match without a record (#2730).
  const rowed = new Set(listedPlayers(counted.players, counted.everyGoal))
  const listed = counted.players.filter(
    (player) => rowed.has(player) || counted.unrecorded?.carded.has(player.playerId) === true,
  )
  const table = seasonFigureTable({ ...counted, players: listed }, whole)
  const count = table.rows.length
  const partly = cardsPartly(figures)
  const sentences = (
    counted.everyGoal === undefined
      ? [
          // Without any record the sentence of the cards says it all.
          figures.known === 0 && partly ? undefined : basedOnSentence(figures),
          ...missingSentences(table.columns),
          partly ? unknownCardsNote : undefined,
          unknownMinutesNote(figures.players),
        ]
      : [
          unknownMinutesNote(figures.players),
          ...partlyLineUpSentences(figures, data.matches, competition),
          table.columns.minutesPerGoal.available
            ? 'Minuten per doelpunt telt alleen de wedstrijden met een opstelling.'
            : undefined,
          ...missingSentences(table.columns),
        ]
  ).filter((sentence) => sentence !== undefined)
  const competitions = data.matches.map((match) => match.competition)
  const imageSeason = season === now ? undefined : season
  const roster = await loadSeasonRoster(allPlayersPath, season, competition)
  const without =
    roster === undefined
      ? undefined
      : playersWithoutMatches({
          competition,
          competitions,
          current: imageSeason === undefined,
          figures: counted,
          roster,
          season: whole,
        })

  return layout(
    competition,
    <Card as="div">
      {count === 0 ? (
        <Text>
          {partly
            ? 'We kennen geen kaarten van onze spelers.'
            : imageSeason === undefined
              ? 'Er staan nog geen spelers in de wedstrijdgegevens.'
              : `In de wedstrijdgegevens van ${imageSeason} staan geen spelers.`}
        </Text>
      ) : (
        <>
          <DataTable
            caption={`Alle spelers die speelden voor sc Heerenveen in het seizoen ${season}, in ${competitionWords(competition, competitions)}, met al hun cijfers`}
            columns={[playerColumn, ...tableColumnsOf()]}
            defaultSort={startingOrder(sorteer, table.columns, richting)}
            groups={allPlayersGroups}
            legend={tableLegend(legendColumns)}
            rowNumbers
            rows={rowsOf(table.rows).map((row, index) => {
              const player = table.rows[index]!

              return {
                ...row,
                display: <PlayerName givenName={player.givenName} href={player.href} surname={player.surname} />,
              }
            })}
            sortFields={{ columns: tableSortFields(sorteer), form: allPlayersPickerId }}
          />
          <PlayersWithoutMatches without={without} />
        </>
      )}
      {count === 0 && !partly ? null : <DataLine missing={sentences} />}
    </Card>,
    {
      assistList: noAssistListSentence({ competition, figures, whole }) === undefined,
      // A season with only cards has no card Speeltijd per speler to go back to.
      card: !figures.seasonHasRecords && sorteer === undefined ? allPlayersCardLinks.cards : cardOfSort(sorteer),
      credit,
      // A table with fewer than two rows does not sort, so it gives the picker nothing.
      sort: count < 2 ? keptSort : {},
    },
  )
}

/**
 * The layout: the link back to the card of the season, the heading, the choices beside it
 * (under it on a phone), one card across the page (or a notice in its place) and the credit.
 * The source order is the order on a phone and of the keyboard.
 */
function AllPlayersLayout({
  back,
  children,
  competition,
  credit,
  matches,
  season,
  seasons,
  sort,
}: {
  back: { href: string; page: string }
  children: ReactNode
  competition: Parameters<typeof competitionFields>[0]
  credit?: ReactNode
  matches: Parameters<typeof CompetitionSwitch>[0]['matches']
  season: string
  seasons: readonly string[]
  sort: Record<string, string>
}) {
  const areas = {
    narrow: ['back', 'head', 'toolbar', 'list', ...(credit === undefined ? [] : ['credit'])],
    wide: ['back back', 'head toolbar', 'list list', ...(credit === undefined ? [] : ['credit credit'])],
  }

  return (
    <Page.Main areas={areas}>
      <Page.Back>
        <Text>
          <Link href={back.href} icon="arrow-left">
            {`${back.page} ${season}`}
          </Link>
        </Text>
      </Page.Back>
      <Page.Cell area="head">
        <Heading level={1}>{title}</Heading>
        <FailedPartNotice />
      </Page.Cell>
      <Page.Toolbar>
        <SeasonPicker
          action={pickerPathOf(allPlayersPath)}
          fields={{ ...competitionFields(competition), ...sort }}
          id={allPlayersPickerId}
          options={seasonChoices(seasons)}
          size="small"
          value={seasonSlug(season)}
        />
        <CompetitionSwitch
          address={allPlayersAddress(season, seasonOf(new Date()))}
          competition={competition}
          matches={matches}
        />
      </Page.Toolbar>
      <Page.Cell area="list">{children}</Page.Cell>
      {credit === undefined ? null : <Page.Cell area="credit">{credit}</Page.Cell>}
    </Page.Main>
  )
}

/**
 * The link back: the page of the card, with the season, the competition and the anchor. A
 * season without a list of assists has no card Assists (#2707), so its link has no anchor.
 */
function backTo(card: BackCard, season: string, now: string, competition: CompetitionChoice, assistList: boolean) {
  const [path, page] = card.page === 'goals' ? [playerGoalsPath, 'Doelpunten'] : [playerPlayingTimePath, 'Speeltijd']

  const without = card.anchor === undefined || (card.anchor === allPlayersCardLinks.assists.anchor && !assistList)
  const anchor = without ? '' : `#${card.anchor}`

  return { href: `${seasonAddress(path, season, now)}${competitionQuery(competition)}${anchor}`, page }
}

/**
 * The table of a choice without a line-up (see `goalsAndCardsTable`), numbered as the table of
 * all figures, with its legend under it.
 */
function GoalsAndCards({
  caption,
  cards,
  direction,
  players,
  sort,
}: {
  caption: string
  cards: boolean
  direction: string | string[] | undefined
  players: readonly SeasonPlayerRow[]
  sort: string | string[] | undefined
}) {
  const table = goalsAndCardsTable(players, cards, sort, direction)

  return (
    <DataTable
      caption={caption}
      columns={[playerColumn, ...table.columns]}
      defaultSort={table.defaultSort}
      legend={tableLegend(table.columns)}
      rowNumbers
      rows={table.rows.map((row, index) => {
        const { givenName, href, surname } = players[index]!

        return { ...row, display: <PlayerName givenName={givenName} href={href} surname={surname} /> }
      })}
      sortFields={{ columns: table.sortFields, form: allPlayersPickerId }}
    />
  )
}

/**
 * The figures from the match records of the season, or undefined when they could not be read
 * (the error is logged): without them the page can't say what it has, so it shows the error
 * page.
 */
async function loadFigures(season: string, competition: Parameters<typeof getSeasonRecordFigures>[1]) {
  try {
    return await getSeasonRecordFigures(season, competition)
  } catch (error) {
    console.error(`Could not read the match records for ${allPlayersPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The seasons that have a match record, or undefined when they could not be read (logged). */
async function loadRecordSeasons() {
  try {
    return await getRecordSeasons()
  } catch (error) {
    logFailedPart(`Could not read the seasons with records for ${allPlayersPath}: ${reasonOf(error)}`)

    return undefined
  }
}
