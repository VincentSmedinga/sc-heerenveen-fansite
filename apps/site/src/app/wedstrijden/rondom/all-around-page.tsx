import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { AttendanceRecordsCard } from '#src/AllSeasonsCards'
import { parseCompetition } from '#src/competition'
import { sourceOf } from '#src/match-sources'
import { attendanceRecordsOf, choiceFor, playedMatchesOf } from '#src/matches'
import { OpponentsCredit } from '#src/OpponentViews'
import { pointsOverSeasons } from '#src/points'
import { refereesOf, topRefereeCount } from '#src/referees'
import { RefereesCard } from '#src/RefereesCard'
import { aroundPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { aroundKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The address of Rondom of all seasons, `/wedstrijden/rondom/alle`. */
export const allAroundPath = '/wedstrijden/rondom/alle'

/** The title, description and canonical address of Rondom of all seasons. */
export const allAroundMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(allAroundPath, 'Rondom sinds 1990/91')

/**
 * Rondom of all seasons since 1990/91, `/wedstrijden/rondom/alle`: the theme page of a season
 * (see AroundPage) with every card counting every match. Toeschouwers has a line with the
 * average of each season in place of the bar for each match, Scheidsrechters shows its top,
 * and there is no Formaties. A value of `?competitie=` that is not known, or given twice, is
 * the page "niet gevonden".
 */
export async function AllAroundPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { competitie } = await searchParams
  const chosen = parseCompetition(competitie)

  if (chosen === undefined) {
    notFound()
  }

  const loaded = await loadAllSeasons(allAroundPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={allSeasonsAddress(aroundPath)} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competition = choiceFor(matches, chosen)
  const choices = <ThemeChoices competition={competition} matches={matches} path={aroundPath} seasons={seasons} />

  if (attendanceRecordsOf(matches).known === 0 && refereesOf(matches, 'all').known === 0) {
    return (
      <ThemePage
        choices={choices}
        notice={<ThemeNotice>We hebben nog geen toeschouwers of scheidsrechters.</ThemeNotice>}
        theme="Rondom"
      />
    )
  }

  const since = seasons.at(-1) ?? '1990/91'
  const attendance = attendanceRecordsOf(matches, competition)
  const referees = refereesOf(matches, competition, { top: topRefereeCount })
  // Three points for a win in every season, and the card says so when one gave two. Only the
  // matches of the referees that the top compares count for that: those with enough matches.
  const compared = new Set(
    refereesOf(matches, competition, { top: Number.POSITIVE_INFINITY }).rows.map(({ name }) => name),
  )
  const points = pointsOverSeasons(
    playedMatchesOf(matches, competition).filter((match) => compared.has(match.referee?.trim() ?? '')),
  )

  return (
    <ThemePage
      choices={choices}
      columns="equal"
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={aroundKeyFigures(
        {
          average: attendance.average,
          most: attendance.mostHome,
          // Every referee, and not only those with enough matches for the top of the card.
          referees: refereesOf(matches, competition).referees,
        },
        competition,
        matches.map((match) => match.competition),
        since,
      )}
      main={{
        cards: <AttendanceRecordsCard competition={competition} matches={matches} since={since} />,
        label: 'De toeschouwers',
      }}
      side={
        referees.known === 0
          ? undefined
          : { cards: <RefereesCard {...referees} points={points} surface="default" top />, label: 'De scheidsrechters' }
      }
      theme="Rondom"
    />
  )
}
