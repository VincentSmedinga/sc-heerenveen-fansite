import type { Metadata } from 'next'

import { notFound } from 'next/navigation'

import { AttendanceRecordsCard } from '#src/AllSeasonsCards'
import { parseCompetition } from '#src/competition'
import { europeanRefereesOf, recentRefereeCount } from '#src/european-referees'
import { EuropeanRefereesCard } from '#src/EuropeanRefereesCard'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { attendanceRecordsOf, choiceFor } from '#src/matches'
import { OpponentsCredit } from '#src/OpponentViews'
import { readReportHrefs } from '#src/player-goal-data'
import { comparedRefereesOf, refereesOf, topRefereeCount } from '#src/referees'
import { RefereesCard } from '#src/RefereesCard'
import { aroundPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { aroundKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The address of Rondom of all seasons, `/wedstrijden/rondom/alle`. */
export const allAroundPath = '/wedstrijden/rondom/alle'

/** The title, description and canonical address of Rondom of all seasons. */
export const allAroundMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(allAroundPath, 'Rondom sinds 1990/91')

/**
 * Rondom of all seasons since 1990/91, `/wedstrijden/rondom/alle`: the theme page of a season
 * (see AroundPage) with every card counting every match. Toeschouwers has a line with the
 * average of each season in place of the bar for each match, Scheidsrechters shows its top,
 * and there is no Formaties. The referees stand in the first column; the second has
 * Scheidsrechters in Europa (#2243) and under it Toeschouwers. A value of `?competitie=` that
 * is not known, or given twice, is the page "niet gevonden".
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
  const search = matchLinksOf(await readSearchableMatches(allAroundPath), { competition })
  const { points } = comparedRefereesOf(matches, competition)
  const europe = europeanRefereesOf(matches, competition)
  const reportHrefs = await readReportHrefs(
    allAroundPath,
    {},
    europe.referees.slice(0, recentRefereeCount).flatMap((referee) => referee.matches.map((match) => ({ match }))),
  )
  const crowds = <AttendanceRecordsCard competition={competition} matches={matches} since={since} />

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
      main={
        referees.known === 0
          ? { cards: crowds, label: 'De toeschouwers' }
          : {
              cards: (
                <RefereesCard
                  {...referees}
                  competition={competition}
                  points={points}
                  refereeLink={search.referee}
                  surface="default"
                  top
                />
              ),
              label: 'De scheidsrechters',
            }
      }
      side={
        referees.known === 0
          ? undefined
          : {
              cards: (
                <>
                  <EuropeanRefereesCard {...europe} reportHrefs={reportHrefs} top />
                  {crowds}
                </>
              ),
              label: europe.referees.length === 0 ? 'De toeschouwers' : 'Europa en de toeschouwers',
            }
      }
      theme="Rondom"
    />
  )
}
