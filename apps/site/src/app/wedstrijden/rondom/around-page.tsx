import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { cache } from 'react'

import { awayStadiumsOf } from '#src/away-stadiums'
import { type CompetitionChoice, competitionParam, competitionQuery, parseCompetition } from '#src/competition'
import { reasonOf } from '#src/errors'
import { europeanRefereesOf } from '#src/european-referees'
import { EuropeanRefereesCard } from '#src/EuropeanRefereesCard'
import { formationsOf } from '#src/formations'
import { FormationsCard } from '#src/FormationsCard'
import { matchLinksOf } from '#src/match-links'
import { sourceOf } from '#src/match-sources'
import { attendanceOf, choiceFor, getSeasonFormations, homeAwayOf } from '#src/matches'
import { europeanRefereesCard, refereesCard, stadiumsCard } from '#src/matchShortcuts'
import { AttendanceCard, SourceCredit } from '#src/MatchViews'
import {
  cardNodes,
  contentPage,
  contentShortcuts,
  pageCard,
  pageCards,
  type PageContent,
  withoutCards,
} from '#src/page-cards'
import { keyedBySeason, readSeasonReportHrefs } from '#src/player-goal-data'
import { dutchRefereesOf, refereeCountOf } from '#src/referees'
import { RefereesCard } from '#src/RefereesCard'
import { aroundPath, loadSeasonPage, type SearchParams } from '#src/season-page'
import { allSeasonsAddress, seasonAddress } from '#src/seasons'
import { ServerError } from '#src/ServerError'
import { StadiumsCard } from '#src/StadiumsCard'
import { aroundKeyFigures } from '#src/statistics-key-figures'
import { readAllMatches, readAwayStadiumMatches, readSearchableMatches, themeSeasonMetadata } from '#src/theme-data'
import { aroundSince, sinceLine } from '#src/ThemeLinks'
import { NoMatchesYet, ThemeChoices, ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Rondom of a season. */
export const aroundMetadata = (season: string): Promise<Metadata> =>
  themeSeasonMetadata({
    description: (source) =>
      `De toeschouwers, de scheidsrechters en de formaties van sc Heerenveen 1 in ${season}. Bron: ${source}.`,
    path: aroundPath,
    season,
    theme: 'Rondom',
  })

/**
 * Rondom of a season: `/wedstrijden/rondom` for the current season and
 * `/wedstrijden/rondom/2025-26` for another, which is what the two routes render. It is a
 * theme page (see ThemePage) with two columns of the same width: the choices are the season
 * and the competition, the key figures are the crowds and the number of referees, the first
 * column has Toeschouwers and the second Scheidsrechters in Nederland (#2244),
 * Scheidsrechters in Europa (#2243, in a season with a European match) and Formaties. The
 * line under the key figures has the average crowd of all seasons and links to them (see
 * `sinceLine`). The figures and the cards count all the matches, or those of one choice of
 * competition; a
 * choice without a match in the season counts them all. A card without data is left out or
 * says so, and without a card for it there is no second column. A season that is over has its
 * cards put the season on the image.
 *
 * The current season without a played match has the sentence of every theme page. A season
 * without a number of visitors, a referee or a formation has a sentence of its own, with the
 * way to all seasons. A season that we have no matches of and a value of `?competitie=` that
 * is not known, or given twice, are the page "niet gevonden".
 */
export async function AroundPage({ searchParams, season }: { searchParams: Promise<SearchParams>; season: string }) {
  return contentPage(await readAroundPage(season, parseCompetition((await searchParams)[competitionParam])))
}

/** The bar of Rondom of a season (see `cardShortcuts`). */
export const aroundShortcuts = (season: string, searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readAroundPage(season, parseCompetition((await searchParams)[competitionParam])))

/** The cards and the page of `AroundPage`, read once per request. */
const readAroundPage = cache(async (season: string, chosen: CompetitionChoice | undefined): Promise<PageContent> => {
  const loaded = await loadSeasonPage(season, aroundPath)

  if (chosen === undefined || loaded.kind === 'unknown') {
    return undefined
  }

  const now = new Date()
  const current = season === seasonOf(now)

  if (loaded.kind === 'error') {
    return withoutCards(<ServerError retryHref={seasonAddress(aroundPath, season, seasonOf(now))} />)
  }

  const { data, seasons } = loaded
  const competition = choiceFor(data.matches, chosen)
  const choices = (
    <ThemeChoices
      competition={competition}
      matches={data.matches}
      path={aroundPath}
      season={season}
      seasons={seasons}
    />
  )

  if (current && homeAwayOf(data.matches, 'all').total.played === 0) {
    return withoutCards(
      <ThemePage
        choices={choices}
        notice={
          <NoMatchesYet competition={competition} path={aroundPath} season={season} seasons={seasons} theme="Rondom" />
        }
        theme="Rondom"
      />,
    )
  }

  const seasonFormations = await readFormations(season)
  // Whether any card has something to show, in any competition of the season.
  const known =
    attendanceOf(data.matches).slots.some((slot) => slot.attendance !== null) ||
    refereeCountOf(data.matches, 'all').known > 0 ||
    formationsOf(data.matches, seasonFormations, 'all').known > 0

  if (!known) {
    return withoutCards(
      <ThemePage
        choices={choices}
        notice={
          <ThemeNotice
            links={[
              {
                href: `${allSeasonsAddress(aroundPath)}${competitionQuery(competition)}`,
                label: 'Rondom van alle seizoenen',
              },
            ]}
          >
            {`Van ${season} hebben we geen toeschouwers, scheidsrechters of formaties.`}
          </ThemeNotice>
        }
        theme="Rondom"
      />,
    )
  }

  const [allMatches, searchable] = await Promise.all([readAllMatches(aroundPath), readSearchableMatches(aroundPath)])
  const search = matchLinksOf(searchable, { competition, season })
  const attendance = attendanceOf(data.matches, competition)
  const matches = data.matches.map((match) => ({ ...match, season }))
  const { known: refereesKnown, referees: refereeCount } = refereeCountOf(data.matches, competition)
  const referees = dutchRefereesOf(matches, competition)
  const stadiums = awayStadiumsOf(await readAwayStadiumMatches(aroundPath), competition, { season })
  const formations = formationsOf(data.matches, seasonFormations, competition)
  const europe = europeanRefereesOf(matches, competition)
  const reportHrefs =
    europe.referees.length === 0
      ? new Map<string, string>()
      : keyedBySeason(season, await readSeasonReportHrefs(aroundPath, season))
  // The name of the second column says which of its cards are there.
  const sideCards = [
    ...(refereesKnown === 0 ? [] : ['de scheidsrechters']),
    ...(stadiums.known === 0 ? [] : ['de stadions']),
    ...(formations.rows.length === 0 ? [] : ['de formaties']),
  ]
  const main = pageCards(
    pageCard(
      'toeschouwers',
      'Toeschouwers',
      AttendanceCard({ competition, matches: data.matches, season: current ? undefined : season }),
    ),
  )
  const side =
    sideCards.length === 0
      ? []
      : pageCards(
          pageCard(
            refereesCard.id,
            'Scheidsrechters',
            RefereesCard({ ...referees, refereeLink: search.referee, surface: 'default' }),
          ),
          pageCard(
            europeanRefereesCard.id,
            'Scheidsrechters in Europa',
            EuropeanRefereesCard({ ...europe, reportHrefs }),
          ),
          pageCard(stadiumsCard.id, stadiumsCard.name, StadiumsCard({ ...stadiums, surface: 'default' })),
          pageCard('formaties', 'Formaties', FormationsCard(formations)),
        )
  const page = (
    <ThemePage
      choices={choices}
      columns="equal"
      credit={
        <SourceCredit edited={data.edited} pages={data.pages} season={data.season} source={sourceOf(data.matches)} />
      }
      figures={aroundKeyFigures(
        { average: attendance.average, most: attendance.highest?.match, referees: refereeCount },
        competition,
        data.matches.map((match) => match.competition),
      )}
      line={sinceLine({
        competition,
        fact: aroundSince(allMatches, competition),
        path: aroundPath,
        since: seasons.at(-1) ?? season,
      })}
      main={{ cards: cardNodes(main), label: 'De toeschouwers' }}
      side={
        sideCards.length === 0
          ? undefined
          : {
              cards: cardNodes(side),
              label: capitalised(
                sideCards.length < 2
                  ? sideCards.join('')
                  : `${sideCards.slice(0, -1).join(', ')} en ${sideCards.at(-1)}`,
              ),
            }
      }
      theme="Rondom"
    />
  )

  return { cards: [...main, ...side], page }
})

/** The words with a capital first letter, as a name starts. */
const capitalised = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`

/**
 * Our formations in the matches of a season. The card Formaties is a bonus: when they can't be
 * read, the page shows without it.
 */
async function readFormations(season: string) {
  try {
    return await getSeasonFormations(season)
  } catch (error) {
    console.error(`Could not read the formations for ${aroundPath}: ${reasonOf(error)}`)

    return []
  }
}
