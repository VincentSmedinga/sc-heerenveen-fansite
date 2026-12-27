import type { Metadata } from 'next'

import { Heading, Page, Text } from '@fansite/design-system'
import { cache } from 'react'

import type { ReportAddresses } from '#src/report-data'

import { seasonsCredit } from '#src/all-seasons-credit'
import { matchKey } from '#src/all-time-players'
import { DataLine, missingData } from '#src/DataLine'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { matchSearchPath, parseFilters, viewOf } from '#src/match-search'
import { findScorerMatches, getSearchWorld } from '#src/match-search-data'
import { onThisDayOf, questionsOf, withReports } from '#src/match-search-start'
import { getAllTimeMatches, scorersCoverage } from '#src/matches'
import { MatchSearchFilters, MatchSearchResults, MatchSearchStart } from '#src/MatchSearchViews'
import { pageAreas } from '#src/page-areas'
import { getReportAddressesInTurn } from '#src/report-addresses-in-turn'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { withBranch } from '#src/title'

type SearchParams = Record<string, string | string[] | undefined>

// Render on each request, so the build never reads the database.
export const dynamic = 'force-dynamic'

/** The query as plain text, so `cache` can compare it and the page shares one load. */
function queryOf(params: SearchParams): string {
  const query = new URLSearchParams()

  for (const [name, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) {
      query.append(name, item)
    }
  }

  return query.toString()
}

const rawOf = (query: string): Record<string, string[]> => {
  const raw: Record<string, string[]> = {}

  for (const [name, value] of new URLSearchParams(query)) {
    raw[name] = [...(raw[name] ?? []), value]
  }

  return raw
}

/**
 * Everything the page needs for the query of the address, or undefined when the database can't
 * give it. A page that throws gets an empty page with a 500, so this page catches the error
 * and shows the error page in the HTML. The log says what failed and never what was searched
 * for.
 */
const loadSearch = cache(async (query: string) => {
  try {
    const [{ clubs, countries, matches, referees, seasons }, allMatches] = await Promise.all([
      getSearchWorld(),
      getAllTimeMatches(),
    ])
    const world = { clubs, countries, referees, seasons }
    const filters = parseFilters(rawOf(query), world)
    const scorer = filters.scorer === undefined ? undefined : await findScorerMatches(filters.scorer.words)
    const view = viewOf(matches, filters, scorer, world)
    // The start page has no results; it shows the questions and the day instead,
    // counted from the same list, with the date of now in the Netherlands.
    const onThisDay = view.chosen ? undefined : onThisDayOf(matches, new Date())
    const shownSeasons = [
      ...new Set([
        ...view.result.seasons.flatMap((group) => group.matches.map((match) => match.season)),
        ...(onThisDay?.matches.map((match) => match.season) ?? []),
      ]),
    ]
    // A round has the same name in every season, so the keys have the season too.
    const addresses = new Map<string, string>()
    const withoutReport = new Set<string>()

    await Promise.all(
      shownSeasons.map(async (season) => {
        const found = await getReportAddressesInTurn(season)

        for (const [key, href] of found) {
          const [competition = '', round = ''] = key.split('|')

          addresses.set(matchKey(season, competition, round), href)

          if (found.withoutReport?.has(key) === true) {
            withoutReport.add(matchKey(season, competition, round))
          }
        }
      }),
    )

    const reportAddresses: ReportAddresses = Object.assign(addresses, { withoutReport })

    const start = view.chosen
      ? undefined
      : {
          onThisDay: onThisDay && withReports(onThisDay, reportAddresses),
          questions: questionsOf(matches, seasons[0] ?? ''),
        }

    return {
      allClubs: clubs.length,
      allReferees: referees.length,
      filters,
      matches: matches.length,
      refereesMissing: missingData(
        matches.filter((match) => match.referee !== null).length,
        matches.length,
        'de scheidsrechter',
      ),
      reportAddresses,
      scorers: scorersCoverage(allMatches, 'all'),
      seasons,
      start,
      view,
    }
  } catch (error) {
    console.error(`Could not search for ${matchSearchPath}: ${reasonOf(error)}`)

    return undefined
  }
})

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const loaded = await loadSearch(queryOf(await searchParams))

  // noindex with a search too: a search engine has no use for a page of results.
  return {
    robots: { follow: false, index: false },
    title: loaded === undefined ? withBranch(serverErrorTitle, reviewBranch()) : 'Zoeken in wedstrijden',
  }
}

export default async function MatchSearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = queryOf(await searchParams)
  const loaded = await loadSearch(query)

  if (loaded === undefined) {
    return <ServerError retryHref={query === '' ? matchSearchPath : `${matchSearchPath}?${query}`} />
  }

  const { allClubs, allReferees, filters, refereesMissing, reportAddresses, scorers, seasons, start, view } = loaded
  const credit = await seasonsCredit({ seasons, squadSeasons: [] })

  return (
    <>
      <Page.Main areas={pageAreas({ before: ['filter'], start: true })} columns="start-side">
        <Page.Cell area="head">
          <Page.Title>
            <Heading level={1}>Zoeken in wedstrijden</Heading>
          </Page.Title>
          <Text appearance="intro">
            Zoek in de wedstrijden van sc Heerenveen, van de Eredivisie tot de Intertoto Cup.
          </Text>
        </Page.Cell>
        {/* The form is for the screen: on paper the chosen filters stand above the results. */}
        <Page.Section area="filter" aria-label="Filters" className="hf-screen-only">
          <MatchSearchFilters
            allClubs={allClubs}
            allReferees={allReferees}
            filters={filters}
            refereesMissing={refereesMissing}
            seasons={seasons}
            view={view}
          />
        </Page.Section>
        <Page.Section area="main" aria-label={start === undefined ? 'Resultaten' : 'Vragen en deze dag'}>
          {start === undefined ? (
            <MatchSearchResults filters={filters} now={new Date()} reportAddresses={reportAddresses} view={view} />
          ) : (
            <MatchSearchStart onThisDay={start.onThisDay} questions={start.questions} />
          )}
          <DataLine missing={[missingData(scorers.known, scorers.played, 'de doelpuntenmakers')]} />
          {credit}
        </Page.Section>
      </Page.Main>
    </>
  )
}
