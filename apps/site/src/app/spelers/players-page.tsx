import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Heading, Page, SeasonPicker } from '@fansite/design-system'
import { cache } from 'react'

import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { readSeasonUitblinker } from '#src/fans/season-uitblinker'
import { seasonSourceOf, sourceName, sourceOf } from '#src/match-sources'
import { scorersCard } from '#src/matchShortcuts'
import { SourceCredit } from '#src/MatchViews'
import { pageMetadata, seasonPageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import { logFailedPart } from '#src/part-failure'
import { CleanSheetsShortCard, RecordShortCard, TopScorersShortCard } from '#src/PlayersTopCards'
import { recordsCoverSeason } from '#src/record-figures'
import { sortedPlayersAddress } from '#src/RecordFiguresCards'
import { loadSeasonPage, pickerPathOf, playerGoalsPath, playersPath } from '#src/season-page'
import { readRecordAddresses } from '#src/season-record-addresses'
import { getSeasonRecordFigures } from '#src/season-record-figures'
import { getSeasonSquad, type SeasonSquad } from '#src/season-squad'
import { getSeasonStaff } from '#src/season-staff'
import { seasonAddress, seasonChoices, seasonSlug } from '#src/seasons'
import { SeasonSquadCard } from '#src/SeasonSquadCard'
import { SeasonUitblinkerCard } from '#src/SeasonUitblinkerCard'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { getSquadChanges } from '#src/squad-changes'
import { getSquadSummary } from '#src/squad-summary'
import { SquadChangesCard } from '#src/SquadChangesCard'
import { SquadSummaryCard } from '#src/SquadSummaryCard'
import { staffGroups } from '#src/staff-groups'
import { StaffCard } from '#src/StaffCard'
import { withBranch } from '#src/title'

/** The route that sends the season picker on to its season (app/spelers/kies). */
export const pickerPath = pickerPathOf(playersPath)

/**
 * The title, description and canonical address of the page Spelers of a season. The current
 * season is the page `/spelers`; another season has an address of its own, which
 * is its canonical address, and a title that names the season.
 */
export async function playersMetadata(season: string): Promise<Metadata> {
  const loaded = await loadSeasonPage(season, playersPath)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }

  const current = seasonOf(new Date())
  const source = seasonSourceOf(loaded.data)

  return season === current
    ? pageMetadata(playersPath, 'Spelers')
    : seasonPageMetadata(playersPath, seasonAddress(playersPath, season, current), {
        description: `De selectie van sc Heerenveen in het seizoen ${season}, met de spelers per positie en de bron erbij: ${source.archive || source.book ? sourceName(source) : 'Wikipedia'}.`,
        title: `Spelers ${season}`,
      })
}

/**
 * The page Spelers of a season: `/spelers` for the current season and
 * `/spelers/2025-26` for another, which is what the two routes render. It has the title row and
 * the season picker, and the card Selectie with every player of the season in parts by position
 * and, under the heading, how complete that list is. That card is white: the squad is what the
 * page is for. Under it stand the white card "Staf" (`StaffCard`, when the season has a head
 * coach or staff) and the white card "Mutaties" (`SquadChangesCard`, when this season and the
 * one before say enough). The figures of the players are on the theme pages Doelpunten
 * and Speeltijd, so the toolbar has no choice of competition. The sidebar has the soft card "In
 * het kort" (`SquadSummaryCard`, when the squad is known), the card "Uitblinker"
 * (`SeasonUitblinkerCard`, when the season has one or the window is open), the four small soft
 * cards Doelpuntenmakers, Assists, Minuten and De nul
 * gehouden (`PlayersTopCards`): the first three with the first three places of their figure
 * and a link to their large card for the same season, and De nul gehouden with its matches in
 * the lists Thuis and Uit. It ends with the credit, which also names the pages of the squad of
 * the season before while the changes are shown. A card without figures is left out, and so
 * are Assists and Minuten when less than half of the played matches of the season have a match
 * record that counts (`recordsCoverSeason`). The sidebar follows the main column on a
 * phone, so the squad comes first there. With five cards or more the page has the bar "Op deze
 * pagina:" (see `playersShortcuts`). A season that has no matches in the database is the page
 * "niet gevonden".
 */
export async function PlayersPage({ season }: { season: string }) {
  return contentPage(await readPlayersPage(season))
}

/** The bar of the page Spelers of a season (see `cardShortcuts`). */
export const playersShortcuts = (season: string) => contentShortcuts(async () => readPlayersPage(season))

/** The cards and the page of `PlayersPage`, read once per request. */
const readPlayersPage = cache(async (season: string): Promise<PageContent> => {
  const loaded = await loadSeasonPage(season, playersPath)

  if (loaded.kind === 'unknown') {
    return undefined
  }

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={seasonAddress(playersPath, season, seasonOf(new Date()))} />)
  }

  const squad = await loadSquad(season)

  if (squad === undefined) {
    return withoutCards(<ServerError retryHref={seasonAddress(playersPath, season, seasonOf(new Date()))} />)
  }

  const { data, seasons } = loaded
  const summary = await loadSummary(squad, season)
  const changes = await loadChanges(squad, season, seasons)
  const staffRows = await loadStaff(season)
  const figures = await loadFigures(season)
  const uitblinker = await readSeasonUitblinker(season)
  const recordAddresses = await readRecordAddresses(playersPath, season)
  const current = seasonOf(new Date())
  const over = season === current ? undefined : season
  const playerGoals = seasonAddress(playerGoalsPath, season, current)
  const showsRecords = figures !== undefined && recordsCoverSeason(figures)
  // Without the rows of the season there is no card: head coaches alone would look like all.
  const groups = staffRows === undefined ? [] : staffGroups(data.coaches, staffRows, season)
  const staffFromBook = staffRows?.some((row) => row.source === 'jubileumboek') === true
  const matchSource = sourceOf(data.matches)
  const squadSource = {
    pages: [...squad.pages, ...(changes?.source.pages.map((page) => ({ ...page, season: changes.previous })) ?? [])],
    wikidata: squad.players.some((player) => player.source === 'wikidata') || changes?.source.wikidata === true,
  }

  const main = pageCards(
    pageCard('selectie', 'Selectie', <SeasonSquadCard over={over} squad={squad} />),
    groups.length > 0 && pageCard('staf', 'Staf', <StaffCard groups={groups} />),
    changes !== undefined && pageCard('mutaties', 'Mutaties', <SquadChangesCard changes={changes} />),
  )
  const side = pageCards(
    summary !== undefined && pageCard('in-het-kort', 'In het kort', <SquadSummaryCard summary={summary} />),
    uitblinker !== undefined && pageCard('uitblinker', 'Útblinker', <SeasonUitblinkerCard uitblinker={uitblinker} />),
    pageCard(
      'kort-doelpuntenmakers',
      'Doelpuntenmakers',
      TopScorersShortCard({ href: `${playerGoals}#${scorersCard.id}`, matches: data.matches }),
    ),
    showsRecords &&
      pageCard(
        'kort-assists',
        'Assists',
        RecordShortCard({ figure: 'assists', figures, href: sortedPlayersAddress(season, 'all', 'assists'), over }),
      ),
    showsRecords &&
      pageCard(
        'kort-minuten',
        'Minuten',
        RecordShortCard({ figure: 'minutes', figures, href: sortedPlayersAddress(season, 'all', 'minutes') }),
      ),
    pageCard(
      'kort-de-nul-gehouden',
      'De nul gehouden',
      CleanSheetsShortCard({ matches: data.matches, over, recordAddresses }),
    ),
  )
  const page = (
    <Page.Main areas={pageAreas({ after: ['side'], toolbar: true })}>
      <Page.Cell area="head">
        <Heading level={1}>Spelers</Heading>
        <FailedPartNotice />
      </Page.Cell>
      <Page.Toolbar>
        <SeasonPicker action={pickerPath} options={seasonChoices(seasons)} size="small" value={seasonSlug(season)} />
      </Page.Toolbar>
      <Page.Section area="main" aria-label="De selectie van het seizoen">
        {cardNodes(main)}
      </Page.Section>
      <Page.Section area="side" aria-label="Meer over de spelers">
        {cardNodes(side)}
        {(data.matches.length > 0 || data.standings.length > 0 || squad.pages.length > 0) && (
          <SourceCredit
            edited={data.edited || staffRows?.some((row) => row.source === 'redactie') === true}
            fromStatsApi={showsRecords && figures.fromStatsApi === true}
            pages={data.pages}
            season={data.season}
            source={{ ...matchSource, book: matchSource.book || staffFromBook }}
            squad={squadSource}
          />
        )}
      </Page.Section>
    </Page.Main>
  )

  return { cards: [...main, ...side], page }
})

/**
 * The changes compared with the season before, or undefined: no card, also when they could not
 * be read (the error is logged).
 */
async function loadChanges(squad: SeasonSquad, season: string, seasons: readonly string[]) {
  try {
    return await getSquadChanges(squad, season, seasons)
  } catch (error) {
    logFailedPart(`Could not read the changes of the squad for ${playersPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The figures of the match records for the cards Assists and Minuten, or undefined when they
 * could not be read (the error is logged): the two cards are left out and the page stays.
 */
async function loadFigures(season: string) {
  try {
    return await getSeasonRecordFigures(season, 'all')
  } catch (error) {
    logFailedPart(`Could not read the match records for ${playersPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The squad of the season, or undefined when it could not be read (the error is logged). */
async function loadSquad(season: string) {
  try {
    return await getSeasonSquad(season)
  } catch (error) {
    console.error(`Could not read the squad for ${playersPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The staff of the season, or undefined when it could not be read (the error is logged). */
async function loadStaff(season: string) {
  try {
    return await getSeasonStaff(season)
  } catch (error) {
    logFailedPart(`Could not read the staff for ${playersPath}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The figures of the card "In het kort", or undefined: no card (error logged). */
async function loadSummary(squad: SeasonSquad, season: string) {
  try {
    return await getSquadSummary(squad, season, new Date())
  } catch (error) {
    logFailedPart(`Could not read the figures of the squad for ${playersPath}: ${reasonOf(error)}`)

    return undefined
  }
}
