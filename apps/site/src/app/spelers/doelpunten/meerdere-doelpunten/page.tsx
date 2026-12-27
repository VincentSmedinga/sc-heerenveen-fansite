import type { Metadata } from 'next'

import {
  DataTable,
  Heading,
  PlayerName,
  ShortMatch,
  type TableColumn,
  Text,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { countRows, matchKey, type MultipleGoals, multipleGoalsOf } from '#src/all-time-players'
import { competitionWords, parseCompetition } from '#src/competition'
import { DataLine, missingData } from '#src/DataLine'
import { reasonOf } from '#src/errors'
import { ListPage } from '#src/ListPage'
import { formatShortDay } from '#src/match-format'
import { shootOutOf } from '#src/match-result'
import { choiceFor, getAllTimeMatches, getEditedMatches, getMatchSeasons, getMatchSource } from '#src/matches'
import { pageMetadata } from '#src/metadata'
import { getSourcePages } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { readReportHrefs } from '#src/player-goal-data'
import { playerGoalsOf } from '#src/player-goals'
import { multipleGoalsCard } from '#src/PlayerGoalsCards'
import { allMultipleGoalsPath, playerGoalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

const title = 'Meerdere doelpunten sinds 1990/91'

/** The column of the table per player: how often. */
const timesColumn = { icon: 'doubles', name: 'keer' } as const satisfies TableColumn

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadMultipleGoals = cache(async () => {
  try {
    const [matches, seasons, pages, edited, source] = await Promise.all([
      getAllTimeMatches(),
      getMatchSeasons(),
      getSourcePages(),
      getEditedMatches(),
      getMatchSource(),
    ])

    return { edited, matches, pages, seasons, source }
  } catch (error) {
    console.error(`Could not read the matches for ${allMultipleGoalsPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Meerdere doelpunten sinds 1990/91, `/spelers/doelpunten/meerdere-doelpunten` (#2703): every
 * time a player scored twice or more in one match, in one table, the most goals first and then
 * the newest first, and how often each player did it. It counts what the card Meerdere
 * doelpunten of all seasons counts, which leads here. A value of `?competitie=` that is not
 * known, or given twice, is the page "niet gevonden". It works without JavaScript, which only
 * adds the sorting.
 */
export default async function AllMultipleGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadMultipleGoals()

  if (loaded === undefined) {
    return <ServerError retryHref={allMultipleGoalsPath} />
  }

  const { edited, matches, pages, seasons, source } = loaded
  const competition = choiceFor(matches, chosen)
  const layout = {
    address: allMultipleGoalsPath,
    back: { anchor: multipleGoalsCard.id, label: 'Doelpunten', path: allSeasonsAddress(playerGoalsPath) },
    competition,
    matches,
    title,
  }

  if (playerGoalsOf(matches, 'all').played === 0) {
    return (
      <ListPage {...layout}>
        <Text>We hebben nog geen uitslagen.</Text>
      </ListPage>
    )
  }

  const { all, list } = multipleGoalsOf(matches, competition)
  const { known, played } = playerGoalsOf(matches, competition)
  const reportHrefs = await readReportHrefs(allMultipleGoalsPath, {}, list)
  const words = competitionWords(
    competition,
    matches.map((match) => match.competition),
  )
  const since = matches.map((match) => match.season).sort()[0] ?? ''
  const total = list.length
  const line = `${formatNumber(total)} keer twee of meer doelpunten in een wedstrijd, de meeste bovenaan.`

  return (
    <ListPage
      {...layout}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      line={total === 0 ? undefined : line}
    >
      {total === 0 ? (
        <Text>We kennen geen speler met twee of meer doelpunten in deze wedstrijden.</Text>
      ) : (
        <>
          <Heading level={2}>Per wedstrijd</Heading>
          <DataTable
            appearance="text"
            caption={`Elke keer twee of meer doelpunten voor sc Heerenveen sinds ${since}, in ${words}`}
            columns={[{ date: true, name: 'Datum', quiet: true }, 'Speler', 'Wedstrijd']}
            rows={list.map((item) => rowOf(item, reportHrefs))}
          />
          <Heading level={2}>Per speler</Heading>
          <TopScorersTable
            caption={`Hoe vaak elke speler twee of meer doelpunten maakte voor sc Heerenveen sinds ${since}, in ${words}`}
            figure={timesColumn}
            rows={countRows(all)}
          />
          <DataLine missing={[missingData(known, played, 'de doelpunten')]} />
        </>
      )}
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadMultipleGoals()) === undefined ? errorMetadata() : pageMetadata(allMultipleGoalsPath, title)
}

/**
 * A row of the table: the day, the player with the number of goals and the match
 * in one short line, a link when it has a page. The day sorts on the date, the player on the
 * surname and the match on the opponent.
 */
function rowOf({ goals, id, match, scorer, sortName }: MultipleGoals, reportHrefs: ReadonlyMap<string, string>) {
  const { competition, date, extraTime, goalsAgainst, goalsFor, home, neutral, opponent, round, season } = match

  return {
    cells: [
      {
        content: (
          <PlayerName givenName={scorer.givenName} href={scorer.href} lineBehind surname={scorer.surname}>
            {`${goals} doelpunten`}
          </PlayerName>
        ),
        sortValue: `${sortName}, ${scorer.givenName ?? ''}`,
      },
      {
        content: (
          <ShortMatch
            extraTime={extraTime}
            goalsAgainst={goalsAgainst}
            goalsFor={goalsFor}
            home={home}
            href={reportHrefs.get(matchKey(season, competition, round))}
            neutral={neutral}
            opponent={opponent}
            {...shootOutOf(match)}
          />
        ),
        sortValue: opponent,
      },
    ],
    header: formatShortDay(date),
    // Two players can each score twice in the same match.
    id: `${date}-${id}`,
    sortHeader: date,
  }
}
