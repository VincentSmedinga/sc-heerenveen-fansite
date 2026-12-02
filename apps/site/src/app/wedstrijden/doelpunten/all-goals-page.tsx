import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { parseCompetition } from '#src/competition'
import { GoalsInAMatchCard } from '#src/GoalsInAMatchCard'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { choiceFor, cleanSheetsOf, homeAwayOf } from '#src/matches'
import { CleanSheetsCard, GoalsPerQuarterCard } from '#src/MatchViews'
import { OpponentsCredit } from '#src/OpponentViews'
import { matchPenaltiesOf } from '#src/penalties'
import { PenaltiesCard } from '#src/PenaltiesCard'
import { goalsPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { goalsKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { ScorersLinkCard } from '#src/ThemeLinks'
import { ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The address of Doelpunten of all seasons, `/wedstrijden/doelpunten/alle`. */
export const allGoalsPath = '/wedstrijden/doelpunten/alle'

/** The title, description and canonical address of Doelpunten of all seasons. */
export const allGoalsMetadata = (): Promise<Metadata> =>
  themeAllSeasonsMetadata(allGoalsPath, 'Doelpunten sinds 1990/91')

/**
 * Doelpunten of all seasons since 1990/91, `/wedstrijden/doelpunten/alle`: the theme page of
 * a season (see GoalsPage) with every card counting every match. De nul gehouden has two
 * sentences in place of its list. A value of `?competitie=` that is not known, or given twice,
 * is the page "niet gevonden".
 */
export async function AllGoalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons(allGoalsPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={allSeasonsAddress(goalsPath)} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <ThemeChoices competition={competition} matches={matches} path={goalsPath} seasons={seasons} />

  if (homeAwayOf(matches, 'all').total.played === 0) {
    return (
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>}
        theme="Doelpunten"
      />
    )
  }

  const since = seasons.at(-1) ?? '1990/91'
  const search = matchLinksOf(await readSearchableMatches(allGoalsPath), { competition })

  return (
    <ThemePage
      choices={choices}
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={goalsKeyFigures(
        homeAwayOf(matches, competition).total,
        cleanSheetsOf(matches, competition).matches.length,
        competition,
        matches.map((match) => match.competition),
        since,
      )}
      main={{
        cards: (
          <>
            <GoalsPerQuarterCard beside competition={competition} matches={matches} since={since} surface="default" />
            <GoalsInAMatchCard competition={competition} matches={matches} since={since} />
          </>
        ),
        label: 'De doelpunten per kwartier en per wedstrijd',
      }}
      side={{
        cards: (
          <>
            <CleanSheetsCard
              competition={competition}
              matches={matches}
              now={new Date()}
              search={search}
              since={since}
            />
            <PenaltiesCard {...matchPenaltiesOf(matches, competition)} />
            <ScorersLinkCard competition={competition} since={since} />
          </>
        ),
        label: 'De nul, de strafschoppen en de doelpuntenmakers',
      }}
      theme="Doelpunten"
    />
  )
}
