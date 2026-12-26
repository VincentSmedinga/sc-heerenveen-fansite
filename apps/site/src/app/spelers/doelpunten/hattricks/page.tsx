import type { Metadata } from 'next'

import { DataTable, PlayerName, ShortMatch, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { type Hattrick, hattricksOf, matchKey } from '#src/all-time-players'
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
import { hattricksAndPenaltiesCard } from '#src/PlayerGoalsCards'
import { allHattricksPath, playerGoalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { errorMetadata } from '#src/theme-data'

// Render on each request, so the build never reads the database. getAllTimeMatches caches the
// data itself.
export const dynamic = 'force-dynamic'

const title = 'Hattricks sinds 1990/91'

/**
 * What the page reads, or undefined when it can't be read (the error is logged): a page that
 * throws gets an empty page with a 500 from Next.js, so the page shows the error page itself,
 * in the HTML. The page and its metadata share the reading per request.
 */
const loadHattricks = cache(async () => {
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
    console.error(`Could not read the matches for ${allHattricksPath}: ${reasonOf(error)}`)

    return undefined
  }
})

/**
 * Hattricks sinds 1990/91, `/spelers/doelpunten/hattricks` (#2059): every hattrick of all
 * seasons in one table, the newest first, with the day, the player and the match. It counts
 * what the part Hattricks of the card Hattricks en strafschoppen of all seasons counts, which
 * leads here. A value of `?competitie=` that is not known, or given twice, is the page "niet
 * gevonden". It works without JavaScript, which only adds the sorting.
 */
export default async function AllHattricksPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadHattricks()

  if (loaded === undefined) {
    return <ServerError retryHref={allHattricksPath} />
  }

  const { edited, matches, pages, seasons, source } = loaded
  const competition = choiceFor(matches, chosen)
  const layout = {
    address: allHattricksPath,
    back: { anchor: hattricksAndPenaltiesCard.id, label: 'Doelpunten', path: allSeasonsAddress(playerGoalsPath) },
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

  const { list, total } = hattricksOf(matches, competition)
  const { known, played } = playerGoalsOf(matches, competition)
  const reportHrefs = await readReportHrefs(allHattricksPath, {}, list)
  const words = competitionWords(
    competition,
    matches.map((match) => match.competition),
  )
  const since = matches.map((match) => match.season).sort()[0] ?? ''
  const line = total === 1 ? '1 hattrick voor ons.' : `${formatNumber(total)} hattricks voor ons, de nieuwste bovenaan.`

  return (
    <ListPage
      {...layout}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={source} />}
      line={total === 0 ? undefined : line}
    >
      {total === 0 ? (
        <Text>We kennen geen hattrick in deze wedstrijden.</Text>
      ) : (
        <>
          <DataTable
            appearance="text"
            caption={`Alle hattricks voor sc Heerenveen sinds ${since}, in ${words}`}
            columns={[{ date: true, name: 'Datum', quiet: true }, 'Speler', 'Wedstrijd']}
            rows={list.map((hattrick) => rowOf(hattrick, reportHrefs))}
          />
          <DataLine missing={[missingData(known, played, 'de doelpunten')]} />
        </>
      )}
    </ListPage>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  return (await loadHattricks()) === undefined ? errorMetadata() : pageMetadata(allHattricksPath, title)
}

/**
 * A row of the table: the day, the player (with the number of goals from four on) and the match
 * in one short line, a link when it has a page. The day sorts on the date, the player on the
 * surname and the match on the opponent.
 */
function rowOf({ goals, id, match, scorer, sortName }: Hattrick, reportHrefs: ReadonlyMap<string, string>) {
  const { competition, date, extraTime, goalsAgainst, goalsFor, home, neutral, opponent, round, season } = match

  return {
    cells: [
      {
        content: (
          <PlayerName givenName={scorer.givenName} href={scorer.href} lineBehind surname={scorer.surname}>
            {goals > 3 ? `(${goals} doelpunten)` : undefined}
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
    // Two players can each score a hattrick in the same match.
    id: `${date}-${id}`,
    sortHeader: date,
  }
}
