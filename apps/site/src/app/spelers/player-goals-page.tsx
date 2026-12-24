import type { Metadata } from 'next'

import { Heading, Link, Page, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound, permanentRedirect } from 'next/navigation'

import { competitionParam, competitionQuery, leagueLabel, parseCompetition } from '#src/competition'
import { CompetitionLinks } from '#src/CompetitionSwitch'
import { reviewBranch } from '#src/env'
import { reasonOf } from '#src/errors'
import { seasonPageMetadata } from '#src/metadata'
import { playerGoalsListAddress } from '#src/player-address'
import { goalCompetitionOptions, goalSeasonsOf, hasGoalsPage } from '#src/player-goal-list'
import { loadPlayerPage, playerAddress } from '#src/player-page'
import { loadPlayerSeasonFacts, type PlayerSeasonFacts } from '#src/player-seasons'
import { PlayerGoalLine } from '#src/PlayerGoalLine'
import { PlayerMatchSeasons, seasonArea } from '#src/PlayerMatchSeasons'
import { playersPath, type SearchParams } from '#src/season-page'
import { ServerError, serverErrorTitle } from '#src/ServerError'
import { SwitchLinks } from '#src/SwitchLinks'
import { withBranch } from '#src/title'

import { readMatchAddresses, readPlayerCredit } from './player-page'

/** The line under the list of a season in which not every goal of ours has its maker. */
export const unknownScorersNote = 'Niet van elke wedstrijd van dit seizoen kennen we de doelpuntenmakers.'

/** What a season says when we don't know of any match in which he scored. */
export const noKnownGoalsNote = 'Van dit seizoen weten we niet in welke wedstrijden hij scoorde.'

/** The line at the foot of the page. */
export const leftOutNote = 'Eigen doelpunten en doelpunten tegen ons tellen niet mee.'

export async function playerGoalsMetadata(slug: string): Promise<Metadata> {
  const loaded = await loadGoals(slug)

  // A page that failed answers 200, so noindex keeps search engines from keeping it.
  if (loaded.kind === 'error') {
    return { robots: { index: false }, title: withBranch(serverErrorTitle, reviewBranch()) }
  }
  if (loaded.kind !== 'found') {
    return {}
  }

  const { name, slug: current } = loaded.page

  return seasonPageMetadata(playersPath, playerGoalsListAddress(current), {
    description: `De doelpunten van ${name} voor sc Heerenveen, per seizoen en per wedstrijd.`,
    title: `Doelpunten van ${name} – Spelers`,
  })
}

/**
 * The page with every goal a player scored for us, per season and per match (#2525). It works
 * without JavaScript. A player without a known goal has none, and an old address leads to the
 * address of now.
 */
export async function PlayerGoalsPageView({
  searchParams,
  slug,
}: {
  searchParams: Promise<SearchParams>
  slug: string
}) {
  const query = (await searchParams)[competitionParam]
  // An unknown choice counts as everything.
  const asked = parseCompetition(query) ?? 'all'
  const loaded = await loadGoals(slug)

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'moved') {
    permanentRedirect(`${playerGoalsListAddress(loaded.slug)}${competitionQuery(asked)}`)
  }
  if (loaded.kind === 'error') {
    return <ServerError retryHref={playerGoalsListAddress(slug)} />
  }

  const { facts, page } = loaded
  const address = playerGoalsListAddress(page.slug)
  const options = goalCompetitionOptions(facts)
  const chosen = options.includes(asked) ? asked : 'all'
  const seasons = goalSeasonsOf(facts, chosen)
  const goals = seasons.reduce((total, season) => total + season.count, 0)
  const addresses = await readMatchAddresses(seasons.filter(({ matches }) => matches.length > 0).map((s) => s.season))
  const credit = await readPlayerCredit(page, undefined, facts.fromStatsApi === true)
  const seasonAreas = seasons.map((_, index) => seasonArea(index))
  const areas = ['back', 'head', 'toolbar', ...seasonAreas, 'note', 'credit']

  return (
    <Page.Main areas={{ narrow: areas, wide: areas.map((area) => `${area} ${area}`) }}>
      <Page.Back>
        <Text>
          <Link href={playerAddress(page.slug)} icon="arrow-left">
            {page.name}
          </Link>
        </Text>
      </Page.Back>
      <Page.Cell area="head">
        <Heading level={1}>Doelpunten van {page.name}</Heading>
      </Page.Cell>
      <Page.Toolbar>
        <SwitchLinks
          label="Welke lijst"
          options={[
            {
              href: `${address}${competitionQuery(chosen)}`,
              label: `Doelpunten ${formatNumber(goals)}`,
              value: 'goals',
            },
          ]}
          size="small"
          value="goals"
        />
        <CompetitionLinks
          address={address}
          competition={chosen}
          league={leagueLabel(facts.goals.map(({ competition }) => competition))}
          options={options}
        />
      </Page.Toolbar>
      <PlayerMatchSeasons
        amount={(count) => `${formatNumber(count)} ${count === 1 ? 'doelpunt' : 'doelpunten'}`}
        events={(done) => <PlayerGoalLine goals={done} />}
        matchHref={({ competition, round, season }) => addresses.get(season)?.get(`${competition}|${round}`)}
        missing={unknownScorersNote}
        name={`De doelpunten van ${page.name}`}
        nothing={noKnownGoalsNote}
        seasons={seasons}
      />
      <Page.Cell area="note">
        <Text appearance="meta">{leftOutNote}</Text>
      </Page.Cell>
      <Page.Cell area="credit">{credit}</Page.Cell>
    </Page.Main>
  )
}

/** What the page reads of a player, or how it ends: not found, moved or a failed reading. */
async function loadGoals(slug: string) {
  const loaded = await loadPlayerPage(slug)

  if (loaded.kind !== 'found') {
    return loaded
  }

  let facts: PlayerSeasonFacts

  try {
    facts = await loadPlayerSeasonFacts(loaded.page.personId)
  } catch (error) {
    console.error(`Could not read the goals of a player for ${playerGoalsListAddress(slug)}: ${reasonOf(error)}`)

    return { kind: 'error' as const, reason: reasonOf(error) }
  }

  return hasGoalsPage(facts) ? { facts, kind: 'found' as const, page: loaded.page } : { kind: 'unknown' as const }
}
