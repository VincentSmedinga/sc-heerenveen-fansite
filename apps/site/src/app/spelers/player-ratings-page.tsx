import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Heading, Link, Page, Text } from '@fansite/design-system'
import { notFound, permanentRedirect } from 'next/navigation'
import { cache } from 'react'

import {
  type CompetitionChoice,
  competitionParam,
  competitionQuery,
  countsFor,
  leagueLabel,
  optionsOf,
  parseCompetition,
} from '#src/competition'
import { CompetitionLinks } from '#src/CompetitionSwitch'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { FailedPartNotice } from '#src/FailedPartNotice'
import { seasonPageMetadata } from '#src/metadata'
import { logFailedPart } from '#src/part-failure'
import { playerRatingsListAddress } from '#src/player-address'
import { loadPlayerPage, playerAddress } from '#src/player-page'
import { minimumRatings, oldSourceLine, type PlayerRatingList, readPlayerRatingList } from '#src/player-ratings'
import { loadPlayerSeasonFacts } from '#src/player-seasons'
import { seasonArea } from '#src/PlayerMatchSeasons'
import { playerRatingsCardId } from '#src/PlayerRatingsCard'
import { PlayerRatingSeasons } from '#src/PlayerRatingSeasons'
import { playerPlayingTimePath, playersPath, type SearchParams } from '#src/season-page'
import { subjectSeasonHref } from '#src/season-subject'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { withBranch } from '#src/title'

import { readMatchAddresses, readPlayerCredit, readSeasonsWithPage } from './player-page'

const heading = 'Cijfers van de fans voor'

/** The line under the heading: which matches are on the page and what an average counts. */
export const countedNote = `Een wedstrijd staat erbij vanaf ${minimumRatings} cijfers. Het gemiddelde telt elk cijfer.`

/** The player and his ratings, or how it ends. The form Help mee reads it too. */
export const loadRatingList = cache(async (slug: string) => {
  const loaded = await loadPlayerPage(slug)

  if (loaded.kind !== 'found') {
    return loaded
  }

  let list: PlayerRatingList | undefined

  try {
    list = await readPlayerRatingList(loaded.page.personId)
  } catch (error) {
    console.error(`Could not read the ratings of a player for ${playerRatingsListAddress(slug)}: ${reasonOf(error)}`)

    return { kind: 'error' as const, reason: reasonOf(error) }
  }

  return list === undefined ? { kind: 'unknown' as const } : { kind: 'found' as const, list, page: loaded.page }
})

export async function playerRatingsMetadata(slug: string): Promise<Metadata> {
  const loaded = await loadRatingList(slug)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }
  if (loaded.kind !== 'found') {
    return {}
  }

  const { name, slug: current } = loaded.page

  return seasonPageMetadata(playersPath, playerRatingsListAddress(current), {
    description: `De cijfers die fans van sc Heerenveen aan ${name} gaven, per seizoen en per wedstrijd.`,
    title: `${heading} ${name} – Spelers`,
  })
}

/** The choices of the switch: `all` and the competitions of the matches with ratings. */
const optionsOfList = ({ seasons }: PlayerRatingList) => {
  const competitions = seasons.flatMap(({ matches }) => matches.map(({ match }) => match.competition))

  return {
    competitions,
    options: optionsOf(
      (['league', 'playoffs', 'cup', 'europe'] as const).filter((choice) =>
        competitions.some((competition) => countsFor(competition, choice)),
      ),
    ),
  }
}

/** The seasons with the matches of the choice, and no season without one. */
const inChoice = ({ seasons }: PlayerRatingList, choice: CompetitionChoice) =>
  seasons.flatMap((season) => {
    const matches = season.matches.filter(({ match }) => countsFor(match.competition, choice))

    const ratings = season.ratings.filter(({ competition }) => countsFor(competition, choice))

    return matches.length === 0 ? [] : [{ ...season, matches, ratings }]
  })

/**
 * The page with every rating of a player (#2647), per season, the grade first and large
 * (#2672). The newest stands first, or the oldest for a player who has left (#2831). It names
 * no fan: only the average of each match. A player whose card does not link to it has no such
 * page, and an old address leads to the address of now.
 */
export async function PlayerRatingsPageView({
  searchParams,
  slug,
}: {
  searchParams: Promise<SearchParams>
  slug: string
}) {
  // An unknown choice counts as everything.
  const asked = parseCompetition((await searchParams)[competitionParam]) ?? 'all'
  const loaded = await loadRatingList(slug)

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'moved') {
    permanentRedirect(`${playerRatingsListAddress(loaded.slug)}${competitionQuery(asked)}`)
  }
  if (loaded.kind === 'error') {
    return <ServerError retryHref={playerRatingsListAddress(slug)} />
  }

  const { list, page } = loaded
  const address = playerRatingsListAddress(page.slug)
  const { competitions, options } = optionsOfList(list)
  const chosen = options.includes(asked) ? asked : 'all'
  const seasons = inChoice(list, chosen)
  const addresses = await readMatchAddresses(seasons.map(({ season }) => season))
  const credit = await readPlayerCredit(page, undefined, await fromStatsApi(page.personId))
  const seasonLink = {
    href: subjectSeasonHref({
      competition: chosen,
      current: seasonOf(new Date()),
      path: playerPlayingTimePath,
      seasons: await readSeasonsWithPage(address),
    }),
    prefix: 'Speeltijd van' as const,
  }
  const areas = ['back', 'head', 'toolbar', ...seasons.map((_, index) => seasonArea(index)), 'note', 'credit']

  return (
    <Page.Main areas={{ narrow: areas, wide: areas.map((area) => `${area} ${area}`) }}>
      <Page.Back>
        <Text>
          <Link
            href={`${playerAddress(page.slug)}${competitionQuery(chosen)}#${playerRatingsCardId}`}
            icon="arrow-left"
          >
            {page.name}
          </Link>
        </Text>
      </Page.Back>
      <Page.Cell area="head">
        <Heading level={1}>
          {`${heading} `}
          {page.name}
        </Heading>
        <Text appearance="meta">{countedNote}</Text>
        <FailedPartNotice />
      </Page.Cell>
      <Page.Toolbar>
        <CompetitionLinks address={address} competition={chosen} league={leagueLabel(competitions)} options={options} />
      </Page.Toolbar>
      <PlayerRatingSeasons
        choice={chosen}
        matchHref={({ competition, round, season }) => addresses.get(season)?.get(`${competition}|${round}`)}
        name={`De wedstrijden met cijfers van ${page.name}`}
        oldestFirst={page.inSquadNow !== true}
        seasonLink={seasonLink}
        seasons={seasons}
      />
      <Page.Cell area="note">{list.oldSource ? <Text appearance="meta">{oldSourceLine}</Text> : null}</Page.Cell>
      <Page.Cell area="credit">{credit}</Page.Cell>
    </Page.Main>
  )
}

/** Whether a figure of the matches comes from TheStatsAPI; a failed read says no. */
async function fromStatsApi(personId: number) {
  try {
    return (await loadPlayerSeasonFacts(personId)).fromStatsApi === true
  } catch (error) {
    logFailedPart(`Could not read the seasons of a player for the page of his ratings: ${reasonOf(error)}`)

    return false
  }
}
