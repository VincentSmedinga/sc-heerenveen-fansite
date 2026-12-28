import type { ReactNode } from 'react'

import { Card, dotted, Heading, Link, List, Match, Page, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { PlayerListSeason } from './player-goal-list'
import type { CareerMatch } from './player-seasons'
import type { SubjectSeasonLink } from './season-subject'

import { formatShortDay } from './match-format'
import { shootOutOf } from './match-result'

/** The area of a season on the grid of a list page, by its place in the list. */
export const seasonArea = (index: number) => `season-${index}`

/** The id of the heading of a season, which names its card. */
export const seasonHeadingId = (season: string) => `seizoen-${season.replace('/', '-')}`

/**
 * The seasons of a list of a player (#2525): a card per season with its heading, what the
 * season has at the right, its matches side by side and the line that says what we don't know.
 * The matches are the site's `Match`, always with the competition, the home club first, with
 * what he did under each (`extra`). The heading of a season links to its page about the list
 * (#2649).
 */
export function PlayerMatchSeasons<Event>({
  amount,
  events,
  matchHref,
  missing,
  name,
  nothing,
  played,
  seasonLink,
  seasons,
  withoutReport,
}: {
  /** What a season has, such as `7 doelpunten`, for a count above 0. */
  amount: (count: number) => string
  /** What stands under a match for what he did in it, or nothing. */
  events: (events: readonly Event[]) => ReactNode
  matchHref: (match: CareerMatch) => string | undefined
  /** The line under a season of which we don't know everything. */
  missing: string
  /** What the list is of, for a screen reader, such as `De doelpunten van Jan de Vries`. */
  name: string
  /** What a season says instead of the matches when we know none of his in it. */
  nothing: string
  /**
   * The matches he played in a season in the chosen competition, as "Per seizoen" on his page
   * counts them; undefined when we don't know.
   */
  played: (season: string) => number | undefined
  seasonLink: SubjectSeasonLink
  seasons: readonly PlayerListSeason<Event>[]
  /** Whether the page of the match has no report (see `Match`). */
  withoutReport?: (match: CareerMatch) => boolean
}) {
  return seasons.map((season, index) => {
    const id = seasonHeadingId(season.season)

    return (
      <Page.Cell area={seasonArea(index)} key={season.season}>
        <Card aria-labelledby={id}>
          <SeasonTitle
            amount={season.count === 0 ? 'niet bekend' : inMatches(amount(season.count), played(season.season))}
            season={season.season}
            seasonLink={seasonLink}
          />
          {season.matches.length === 0 ? (
            <Text appearance="meta">{nothing}</Text>
          ) : (
            <>
              <List across="short" aria-label={`${name} in ${season.season}, de nieuwste eerst`} plain role="list">
                {season.matches.map(({ events: done, match }) => (
                  <List.Item key={match.id}>
                    <Match
                      competition={match.competition}
                      dateTime={match.matchDate}
                      extra={events(done)}
                      extraTime={match.extraTime === true}
                      goalsAgainst={match.goalsAgainst}
                      goalsFor={match.goalsFor}
                      home={match.home}
                      opponent={match.opponent}
                      reportHref={matchHref(match)}
                      round={match.round}
                      stadium={match.neutral ? match.stadium : undefined}
                      status="played"
                      time={formatShortDay(match.matchDate)}
                      withoutReport={withoutReport?.(match) === true}
                      {...shootOutOf(match)}
                    />
                  </List.Item>
                ))}
              </List>
              {season.incomplete ? <Text appearance="meta">{missing}</Text> : null}
            </>
          )}
        </Card>
      </Page.Cell>
    )
  })
}

/** The head of the card of a season: its heading, linked to its page, and what it has. */
export function SeasonTitle({
  amount,
  season,
  seasonLink,
}: {
  amount: string
  season: string
  seasonLink: SubjectSeasonLink
}) {
  const href = seasonLink.href(season)

  return (
    <Page.Title>
      <Heading id={seasonHeadingId(season)} level={2}>
        {href === undefined ? (
          season
        ) : (
          <Link href={href}>
            <Text as="span" className="hf-visually-hidden">{`${seasonLink.prefix} `}</Text>
            {season}
          </Link>
        )}
      </Heading>
      <Text appearance="meta">{dotted(amount)}</Text>
    </Page.Title>
  )
}

/**
 * What a season has with the matches he played in it: "4 kaarten in 21 wedstrijden". Without
 * a known number of matches it is what the season has alone; so it is with no match at all,
 * which a card from the bench can give.
 */
function inMatches(amount: string, played: number | undefined) {
  return played === undefined || played === 0
    ? amount
    : `${amount} in ${formatNumber(played)} ${played === 1 ? 'wedstrijd' : 'wedstrijden'}`
}
