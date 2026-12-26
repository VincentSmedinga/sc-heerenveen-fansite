import type { ReactNode } from 'react'

import { Card, Heading, Link, List, Match, Page, Text } from '@fansite/design-system'

import type { PlayerListSeason } from './player-goal-list'
import type { CareerMatch } from './player-seasons'
import type { SubjectSeasonLink } from './season-subject'

import { formatShortDay } from './match-format'
import { shootOutOf } from './match-result'

/** The area of a season on the grid of a list page, by its place in the list. */
export const seasonArea = (index: number) => `season-${index}`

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
  seasonLink,
  seasons,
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
  seasonLink: SubjectSeasonLink
  seasons: readonly PlayerListSeason<Event>[]
}) {
  return seasons.map((season, index) => {
    const id = `seizoen-${season.season.replace('/', '-')}`
    const href = seasonLink.href(season.season)

    return (
      <Page.Cell area={seasonArea(index)} key={season.season}>
        <Card aria-labelledby={id}>
          <Page.Title>
            <Heading id={id} level={2}>
              {href === undefined ? (
                season.season
              ) : (
                <Link href={href}>
                  <Text as="span" className="hf-visually-hidden">{`${seasonLink.prefix} `}</Text>
                  {season.season}
                </Link>
              )}
            </Heading>
            <Text appearance="meta">{season.count === 0 ? 'niet bekend' : amount(season.count)}</Text>
          </Page.Title>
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
                      status="played"
                      time={formatShortDay(match.matchDate)}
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
