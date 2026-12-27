import type { PublicLeagueResult } from '@fansite/db/queries'
import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import {
  Card,
  CardLink,
  Cup,
  Heading,
  Page,
  SeasonPicker,
  StandingsTable,
  StandoutResultsTable,
  Text,
} from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { type ReactElement } from 'react'

import { countsFor } from '#src/competition'
import { cupOutcomeOf } from '#src/cup-outcome'
import { DataLine } from '#src/DataLine'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { openGameLinks } from '#src/fans/open-game-views'
import { loadOpenGames } from '#src/fans/open-games'
import { GroupStageTable } from '#src/GroupStageTable'
import { lastFiveOf } from '#src/last-five'
import { leagueGapsOf } from '#src/league-gaps'
import { seasonSourceOf, sourceName, sourceOf } from '#src/match-sources'
import {
  announcementsAhead,
  getLeagueResults,
  homeAwayOf,
  type MatchData,
  overviewOf,
  placePerRoundOf,
  resultsOfSeason,
  resultsPerCompetition,
} from '#src/matches'
import { placePerRoundCard, resultsCardOf, standingsCardOf, standoutResultsCard } from '#src/matchShortcuts'
import {
  imageCredit,
  lastFiveCaption,
  MatchLines,
  noResultsSentence,
  SourceCredit,
  StandingsBehind,
  standingsCaption,
} from '#src/MatchViews'
import { pageMetadata, seasonPageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import { placeLines } from '#src/placeHistory'
import { getLiveReports, getPreviewAddresses, getReportAddresses } from '#src/report-data'
import { getNameBook } from '#src/season-names'
import {
  loadSeasonPage,
  matchesPath,
  pickerPathOf,
  resultsPath,
  type SearchParams,
  seasonThemePath,
} from '#src/season-page'
import { seasonAddress, seasonChoices, seasonSlug } from '#src/seasons'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { parseStandingsView, standingsViewParam } from '#src/standings-view'
import { StandingsSwitch } from '#src/StandingsSwitch'
import { getStandoutRows, standoutLegend } from '#src/standout-results'
import { readAllMatches, readFinalPlaces } from '#src/theme-data'
import { withBranch } from '#src/title'

/** The route that sends the season picker on to its season (app/wedstrijden/kies). */
export const pickerPath = pickerPathOf(matchesPath)

/**
 * The title, description and canonical address of the page of a season. The current season is
 * the page `/wedstrijden`; another season has an address of its own, which is its canonical
 * address, and a title that names the season.
 */
export async function matchesMetadata(season: string): Promise<Metadata> {
  const loaded = await loadSeasonPage(season, matchesPath)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }

  const current = seasonOf(new Date())

  return season === current
    ? pageMetadata(matchesPath, 'Wedstrijden')
    : seasonPageMetadata(matchesPath, seasonAddress(matchesPath, season, current), {
        description: `De uitslagen en de eindstand van sc Heerenveen 1 in het seizoen ${season}, met de bron erbij: ${sourceName(seasonSourceOf(loaded.data))}.`,
        title: `Wedstrijden ${season}`,
      })
}

/**
 * The page of a season: `/wedstrijden` for the current season and `/wedstrijden/2025-26` for
 * another, which is what the two routes render. The title row has the season picker beside the
 * heading. The results are in a card for each competition with a result (Eredivisie, KNVB
 * Beker and so on, the link to the course of the season in the first): the newest first in the
 * current season, which also has the card Programma with every competition on one list, in the
 * first column beside the results, and from the first match to the last in a season that is
 * over, which has no
 * Programma and calls its table Eindstand. Under the table and the results is a link to the
 * card with figures that belongs to it on the theme page Verloop, of the same season. A season
 * that has no matches in the database is the page "niet gevonden".
 *
 * In the current season the match a game of Fans is open for has a link to it under its line
 * (see `openGameLinks`).
 *
 * Our place after each round, the card Verloop op de ranglijst, is on the theme page Verloop,
 * and our place in every season on Historie.
 *
 * The card with the table of the current season has a switch between the whole season and the
 * latest five matches of each club, `?stand=laatste-5` (see StandingsSwitch). It is there only
 * when the results of every club are complete enough (see `lastFiveOf`). An Eindstand has no
 * switch, and any other value is the whole season.
 */
export async function MatchesPage({ searchParams, season }: { searchParams: Promise<SearchParams>; season: string }) {
  const { [standingsViewParam]: standingsChoice } = await searchParams
  const loaded = await loadSeasonPage(season, matchesPath)

  if (loaded.kind === 'unknown') {
    notFound()
  }

  if (loaded.kind === 'error') {
    return <ServerError retryHref={seasonAddress(matchesPath, season, seasonOf(new Date()))} />
  }

  const { data, seasons } = loaded
  const now = new Date()
  const current = season === seasonOf(now)
  // The cards of a season that is over say which one on their image. The current season is the
  // one the image has always been of.
  const imageSeason = current ? undefined : season
  const { programme, results: newestFirst } = overviewOf(data.matches, now)
  // The matches that are drawn and have no opponent yet, which only Programma shows.
  const announcements = current ? announcementsAhead(data.announcements, data.matches, now) : []
  const results = resultsOfSeason(newestFirst, season, now)
  // A card for each competition with a result, the newest first in the current season. A season
  // without a result has the one card Uitslagen.
  const resultCards = resultsPerCompetition(results)
  const cupOutcome = cupOutcomeOf(data.matches)
  // What the league table counts and we have no result of, under the results of the league.
  const gaps = leagueGapsOf(
    ...(await Promise.all([readFinalPlaces(matchesPath), readAllMatches(matchesPath)])),
    'league',
    season,
  )
  const standingsCard = standingsCardOf(current)
  // A season in the Eerste divisie (1991/92 and 1992/93) says so: it is not the Eredivisie.
  const tableName =
    data.standings[0]?.competition === 'Eerste divisie' ? `${standingsCard.name} Eerste divisie` : standingsCard.name
  // The results of every club, for the switch of the table, which only this season has, and for
  // the link to our place after each round.
  const leagueResults = current || data.standings.length > 0 ? await leagueResultsOfSeason(data) : undefined
  const lastFive = current ? lastFiveOfSeason(data, leagueResults, (await getNameBook()).identityOf) : undefined
  // Verloop has the card Verloop op de ranglijst by this same rule; without it, no link.
  const hasPlacePerRound = leagueResults !== undefined && (await hasPlacePerRoundCard(data, leagueResults))
  const lastFiveShown = lastFive !== undefined && parseStandingsView(standingsChoice) === 'last-five'
  // Our results against every club, in the order of the standings of the whole season, also
  // when the table shows the latest five matches. A season without them all has no card.
  const standoutRows = await getStandoutRows(data)
  // What the part with the table holds, for its name: the table and our results.
  const standParts = [
    current ? 'de stand' : 'de eindstand',
    ...(standoutRows === undefined ? [] : [`de ${standoutResultsCard.name.toLowerCase()}`]),
  ]
  // The matches that have a page of their own: their line links to it.
  const reportAddresses = await reportAddressesOf(season)
  const liveReports = reportAddresses === undefined ? undefined : await getLiveReports(season, now)
  const previewAddresses = reportAddresses === undefined ? undefined : await getPreviewAddresses(season)
  // The games of Fans that are open, under their match. Only the current season has them.
  const gameLinks = current
    ? openGameLinks(await loadOpenGames(now, ['prognose', 'uitblinker', 'fjouwer']), season)
    : undefined
  // The course of the season and our place are on the theme page Verloop of the same season.
  const seasonTheme = seasonAddress(seasonThemePath, season, seasonOf(now))

  // The table and what belongs under it. A season that is over has them in one section in the
  // second column; the current season has the table and the rest apart, so the table can stand
  // under Programma on a wide screen.
  const standingsCardNode = (
    <Card
      aria-labelledby={standingsCard.id}
      shareable={imageCredit(data.standings.length > 0, imageSeason)}
      surface="soft"
    >
      <Heading anchor id={standingsCard.id} level={2}>
        {tableName}
      </Heading>
      {data.standings.length === 0 ? (
        <Text>
          {current
            ? 'We hebben de stand nog niet gevonden. Kijk straks nog eens.'
            : `Van ${season} hebben we de eindstand niet.`}
        </Text>
      ) : (
        <>
          {lastFive !== undefined && (
            <StandingsSwitch
              address={seasonAddress(matchesPath, season, seasonOf(now))}
              anchor={standingsCard.id}
              view={lastFiveShown ? 'last-five' : 'season'}
            />
          )}
          <StandingsTable
            caption={
              lastFiveShown ? lastFiveCaption(lastFive.lastResultOn) : standingsCaption(data.standings, tableName)
            }
            rows={lastFiveShown ? lastFive.rows : data.standings}
          />
          {/* An Eindstand no longer changes, so only this season can be behind. */}
          {current && <StandingsBehind matches={data.matches} now={now} />}
          <DataLine limits={[`alleen de ${data.standings[0]?.competition}`]} />
          {hasPlacePerRound && (
            <CardLink href={`${seasonTheme}#${placePerRoundCard.id}`}>Naar het verloop op de ranglijst</CardLink>
          )}
        </>
      )}
    </Card>
  )
  const hasCredit = data.matches.length > 0 || data.standings.length > 0 || announcements.length > 0
  const hasRest = standoutRows !== undefined || hasCredit
  const restOfStand = (
    <>
      {standoutRows !== undefined && (
        <Card aria-labelledby={standoutResultsCard.id}>
          <Heading anchor id={standoutResultsCard.id} level={2}>
            {standoutResultsCard.name}
          </Heading>
          <StandoutResultsTable
            caption={`Onze uitslagen tegen elke club in de ${data.standings[0]?.competition ?? ''} ${season}, op volgorde van de ${current ? 'stand van nu' : 'eindstand'}`}
            rows={standoutRows}
            standoutName={standoutLegend}
          />
          <DataLine limits={[`alleen de ${data.standings[0]?.competition}`]} />
          {/* Resultaten has the card Thuis en uit once a match of the season is played. */}
          {homeAwayOf(data.matches, 'all').total.played > 0 && (
            <CardLink href={`${seasonAddress(resultsPath, season, seasonOf(now))}#thuis-en-uit`}>
              Naar thuis en uit
            </CardLink>
          )}
        </Card>
      )}
      {hasCredit && (
        <SourceCredit
          edited={data.edited}
          pages={withGroupPages(data)}
          season={data.season}
          source={sourceOf(data.matches)}
        />
      )}
    </>
  )
  // What the part under the results holds in the current season, for its name.
  const restParts = standParts.slice(1)

  const resultAreas = resultCards.length === 0 ? ['results-0'] : resultCards.map((_, index) => `results-${index}`)
  // A season that is over has the table in the second column, before the results in the source.
  // The current season has its two columns in Page.Columns: the order in the source is the
  // order on a phone (Programma, the results, the table, the rest), and on a wide screen the
  // table stands under Programma and the rest under the results.
  const areas = current
    ? pageAreas({ main: ['columns'], toolbar: true })
    : pageAreas({ before: ['stand'], main: resultAreas, toolbar: true })

  // The cards with results: in a cell each, or in a column of the current season.
  const wrapResults = (area: string, card: ReactElement) =>
    current ? (
      card
    ) : (
      <Page.Cell area={area} key={area}>
        {card}
      </Page.Cell>
    )
  const resultCardNodes =
    resultCards.length === 0
      ? wrapResults(
          'results-0',
          <Card aria-labelledby="uitslagen">
            <Heading anchor id="uitslagen" level={2}>
              Uitslagen
            </Heading>
            <Text>{noResultsSentence(imageSeason)}</Text>
          </Card>,
        )
      : resultCards.map(({ competition, matches }, index) => {
          const { id, name } = resultsCardOf(competition)

          return wrapResults(
            `results-${index}`,
            <Card aria-labelledby={id} key={competition}>
              <Heading anchor id={id} level={2}>
                {name}
              </Heading>
              <MatchLines
                gameLinks={gameLinks}
                liveReports={liveReports}
                matches={matches}
                now={now}
                reportAddresses={reportAddresses}
                withCompetition={false}
              />
              <GroupStageTable
                rows={data.groupStandings.filter((row) => row.competition === competition)}
                season={season}
              />
              {competition === 'KNVB Beker' && cupOutcome?.kind === 'lost' && <Text>{cupOutcome.line}</Text>}
              {competition === 'KNVB Beker' && cupOutcome?.kind === 'won' && <Cup />}
              {countsFor(competition, 'league') && <DataLine missing={gaps.sentences} />}
              {competition === 'Eredivisie' && <SeasonCourseLink href={`${seasonTheme}#vorm`} />}
            </Card>,
          )
        })
  const restLabel = restParts.length > 0 ? sentenceStart(listOf(restParts)) : 'De bron'

  return (
    <>
      <Page.Main areas={areas} columns="equal">
        <Page.Cell area="head">
          <Heading level={1}>Wedstrijden</Heading>
        </Page.Cell>
        <Page.Toolbar>
          <SeasonPicker action={pickerPath} options={seasonChoices(seasons)} size="small" value={seasonSlug(season)} />
        </Page.Toolbar>
        {current ? (
          <Page.Columns area="columns">
            <Page.Column side="start">
              <Card aria-labelledby="programma">
                <Heading anchor id="programma" level={2}>
                  Programma
                </Heading>
                {programme.length === 0 && announcements.length === 0 ? (
                  <Text>
                    {data.matches.length === 0
                      ? 'We hebben het programma nog niet gevonden. Kijk straks nog eens.'
                      : 'Er staan dit seizoen geen wedstrijden meer op het programma.'}
                  </Text>
                ) : (
                  <MatchLines
                    announcements={announcements}
                    gameLinks={gameLinks}
                    matches={programme}
                    now={now}
                    previewAddresses={previewAddresses}
                    reportAddresses={reportAddresses}
                  />
                )}
              </Card>
            </Page.Column>
            <Page.Column side="end">{resultCardNodes}</Page.Column>
            <Page.Column side="start">{standingsCardNode}</Page.Column>
            {hasRest && (
              <Page.Column aria-label={restLabel} side="end">
                {restOfStand}
              </Page.Column>
            )}
          </Page.Columns>
        ) : (
          <>
            <Page.Section area="stand" aria-label={sentenceStart(listOf(standParts))}>
              {standingsCardNode}
              {restOfStand}
            </Page.Section>
            {resultCardNodes}
          </>
        )}
      </Page.Main>
    </>
  )
}

/**
 * Whether Verloop has the card Verloop op de ranglijst of the season, by the rule of that page
 * (`placeLines`). When the names of the clubs can't be read, there is no link to the card: the
 * error is logged.
 */
async function hasPlacePerRoundCard(data: MatchData, results: readonly PublicLeagueResult[]) {
  try {
    const places = placePerRoundOf(results, data.standings, (await getNameBook()).identityOf)

    return places !== undefined && placeLines(places).length > 0
  } catch (error) {
    console.error(`Could not read the names of the clubs for ${matchesPath}: ${reasonOf(error)}`)

    return false
  }
}

/**
 * The table over the latest five matches of the season, or undefined when the card has no
 * switch: the results of every club are not complete enough (see `lastFiveOf`), or they could
 * not be read, which leaves the card as it is without them.
 */
function lastFiveOfSeason(
  data: MatchData,
  results: PublicLeagueResult[] | undefined,
  identityOf: (name: string) => string,
) {
  if (data.standings.length === 0 || results === undefined) {
    return undefined
  }

  return lastFiveOf(data.matches, results, data.standings, identityOf)
}

/**
 * The results of the league for every club in the season of the page, or undefined when they
 * could not be read, which leaves the table without a switch and the link to our place after
 * each round: the error is logged.
 */
async function leagueResultsOfSeason(data: MatchData) {
  try {
    return await getLeagueResults(data.season)
  } catch (error) {
    console.error(`Could not read the league results for ${matchesPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/** A list of parts as Dutch writes it: `a`, `a en b`, `a, b en c`. */
function listOf(parts: readonly string[]) {
  return parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} en ${parts.at(-1)}`
}

/**
 * The addresses of the pages of the matches of a season, for the links in the results. A page
 * is more than a link: when they can't be read, the results are shown without links and the
 * error is logged.
 */
async function reportAddressesOf(season: string) {
  try {
    return await getReportAddresses(season)
  } catch (error) {
    console.error(`Could not read the match reports for ${matchesPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The link under the results to the card with the form of the season, on Verloop. */
function SeasonCourseLink({ href }: { href: string }) {
  return <CardLink href={href}>Het verloop van het seizoen</CardLink>
}

/** The text with a capital at the start. */
function sentenceStart(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * The pages of the season with the page of each table of a group stage, which is credited under
 * the whole page and not under its table (#2168).
 */
function withGroupPages({ groupStandings, pages }: MatchData): MatchData['pages'] {
  const listed = new Set(pages.map((page) => page.title))
  const groups = new Map(
    groupStandings
      .filter((row) => !listed.has(row.sourcePage))
      .map((row) => [
        row.sourcePage,
        { kind: 'matches' as const, language: row.language, readAt: row.readAt, title: row.sourcePage },
      ]),
  )

  return [...pages, ...groups.values()]
}
