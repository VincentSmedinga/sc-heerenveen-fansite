import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { notFound } from 'next/navigation'
import { Fragment } from 'react'

import { AttendanceRecordsCard } from '#src/AllSeasonsCards'
import { awayStadiumsOf, topStadiumCount } from '#src/away-stadiums'
import { parseCompetition } from '#src/competition'
import { europeanRefereesOf, recentRefereeCount } from '#src/european-referees'
import { EuropeanRefereesCard } from '#src/EuropeanRefereesCard'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { attendanceRecordsOf, choiceFor } from '#src/matches'
import { OpponentsCredit } from '#src/OpponentViews'
import { readReportHrefs } from '#src/player-goal-data'
import { dutchRefereesOf, refereeCountOf, topRefereeCount } from '#src/referees'
import { RefereesCard } from '#src/RefereesCard'
import { aroundPath, type SearchParams } from '#src/season-page'
import { allSeasonsAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { StadiumsCard } from '#src/StadiumsCard'
import { aroundKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readAwayStadiumMatches, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The address of Rondom of all seasons, `/wedstrijden/rondom/alle`. */
export const allAroundPath = '/wedstrijden/rondom/alle'

/** The title, description and canonical address of Rondom of all seasons. */
export const allAroundMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(allAroundPath, 'Rondom sinds 1990/91')

/**
 * Rondom of all seasons since 1990/91, `/wedstrijden/rondom/alle`: the theme page of a season
 * (see AroundPage) with every card counting every match. Toeschouwers has a line with the
 * average of each season in place of the bar for each match, Scheidsrechters in
 * Nederland shows its top (#2244), and there is no Formaties. The referees of the Netherlands
 * stand in the first column; the second has Scheidsrechters in Europa (#2243) and under it
 * Toeschouwers. With a choice without Dutch referees, such as Europe, the card of Europe
 * stands in the first column. A value of `?competitie=` that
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

  if (attendanceRecordsOf(matches).known === 0 && refereeCountOf(matches, 'all').known === 0) {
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
  const referees = dutchRefereesOf(matches, competition, { top: topRefereeCount })
  const search = matchLinksOf(await readSearchableMatches(allAroundPath), { competition })
  const europe = europeanRefereesOf(matches, competition)
  const reportHrefs = await readReportHrefs(
    allAroundPath,
    {},
    europe.referees.slice(0, recentRefereeCount).flatMap((referee) => referee.matches.map((match) => ({ match }))),
  )
  const crowds = (
    <AttendanceRecordsCard competition={competition} current={seasonOf(new Date())} matches={matches} since={since} />
  )
  const europeCard = <EuropeanRefereesCard {...europe} reportHrefs={reportHrefs} top />

  const awayMatches = await readAwayStadiumMatches(allAroundPath)
  const stadiums = awayStadiumsOf(awayMatches, competition, { top: topStadiumCount })
  const stadiumsCard =
    stadiums.known > 0 ? (
      <StadiumsCard {...stadiums} surface="default" total={awayStadiumsOf(awayMatches, 'all').stadiums} />
    ) : undefined
  // The Dutch referees stand in the first column, or else the cards of Europe or the crowds.
  // Stadions stands under the referees of Europe, in the second column.
  const main =
    referees.known > 0
      ? {
          cards: (
            <RefereesCard
              {...referees}
              refereeLink={search.referee}
              surface="default"
              top
              total={dutchRefereesOf(matches, 'all').referees}
            />
          ),
          label: 'De scheidsrechters in Nederland',
        }
      : europe.referees.length > 0
        ? { cards: europeCard, label: 'De scheidsrechters in Europa' }
        : { cards: crowds, label: 'De toeschouwers' }
  const sideParts = [
    ...(referees.known > 0 && europe.referees.length > 0 ? [{ card: europeCard, label: 'Europa' }] : []),
    ...(stadiumsCard === undefined ? [] : [{ card: stadiumsCard, label: 'de stadions' }]),
    ...(referees.known > 0 || europe.referees.length > 0 ? [{ card: crowds, label: 'de toeschouwers' }] : []),
  ]
  const side =
    sideParts.length === 0
      ? undefined
      : {
          cards: (
            <>
              {sideParts.map((part) => (
                <Fragment key={part.label}>{part.card}</Fragment>
              ))}
            </>
          ),
          label: sentenceOf(sideParts.map((part) => part.label)),
        }

  return (
    <ThemePage
      choices={choices}
      columns="equal"
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={aroundKeyFigures(
        {
          average: attendance.average,
          most: attendance.mostHome,
          referees: refereeCountOf(matches, competition).referees,
        },
        competition,
        matches.map((match) => match.competition),
        since,
      )}
      main={main}
      side={side}
      theme="Rondom"
    />
  )
}

/** The labels as a sentence that starts with a capital: `A, b en c`. */
function sentenceOf(labels: readonly string[]) {
  const text = labels.length < 2 ? (labels[0] ?? '') : `${labels.slice(0, -1).join(', ')} en ${labels.at(-1)}`

  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`
}
