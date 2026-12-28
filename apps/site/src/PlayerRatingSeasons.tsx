import { Card, DotLine, GradeList, Page, Tag, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { SubjectSeasonLink } from './season-subject'

import { type CompetitionChoice } from './competition'
import { formatShortDay } from './match-format'
import { averageOf, gradeText, minimumMatches, type RatedMatch, type RatedSeason } from './player-ratings'
import { seasonArea, seasonHeadingId, SeasonTitle } from './PlayerMatchSeasons'
import { orderWords, seasonsInOrder } from './season-order'
import { shortMatchProps } from './short-match-props'

/** The competitions of which a match needs no name with its date. */
const leagues = new Set<RatedMatch['match']['competition']>(['Eerste divisie', 'Eredivisie'])

/**
 * The seasons of the page with every rating of a player (#2672): a card per season with its
 * heading, the average and the number of matches, and the matches with the grade in front.
 */
export function PlayerRatingSeasons({
  choice,
  matchHref,
  name,
  oldestFirst = false,
  seasonLink,
  seasons,
}: {
  choice: CompetitionChoice
  matchHref: (match: RatedMatch['match']) => string | undefined
  /** What the list is of, for a screen reader. */
  name: string
  /** Whether he has left, so the oldest season and match stand first (#2831). */
  oldestFirst?: boolean
  seasonLink: SubjectSeasonLink
  seasons: readonly RatedSeason[]
}) {
  return seasonsInOrder(seasons, oldestFirst).map((season, index) => (
    <Page.Cell area={seasonArea(index)} key={season.season}>
      <Card aria-labelledby={seasonHeadingId(season.season)}>
        <SeasonTitle amount={amountOf(season)} season={season.season} seasonLink={seasonLink} />
        <GradeList
          aria-label={`${name} in ${season.season}, ${orderWords(oldestFirst)}`}
          items={season.matches.map(({ average, match, winner }) => {
            const href = matchHref(match)

            return {
              detail: detailOf(match, choice, href !== undefined),
              grade: average,
              key: String(match.id),
              mark: winner ? <Tag tone="uitblinker">Uitblinker</Tag> : null,
              match: {
                ...shortMatchProps(match),
                href,
                linkContext: href === undefined ? undefined : formatShortDay(match.matchDate),
              },
            }
          })}
        />
      </Card>
    </Page.Cell>
  ))
}

/**
 * What a season has: from the matches that make a season count on the card of the player, its
 * average, the one of every rating in the choice, and always the number of matches shown.
 */
function amountOf({ matches, ratings }: RatedSeason) {
  const count = `${formatNumber(matches.length)} ${matches.length === 1 ? 'wedstrijd' : 'wedstrijden'}`

  return matches.length < minimumMatches ? count : `${gradeText(averageOf(ratings))} gemiddeld · ${count}`
}

/**
 * The quiet line under a match: its date, on "Alles" after a cup or European competition. With
 * `named` the name of the link has the date already, so a screen reader doesn't hear it here
 * (#2747).
 */
function detailOf({ competition, matchDate }: RatedMatch['match'], choice: CompetitionChoice, named: boolean) {
  const text = formatShortDay(matchDate)
  const day = named ? (
    <Text aria-hidden="true" as="span">
      {text}
    </Text>
  ) : (
    text
  )

  if (choice !== 'all' || leagues.has(competition)) {
    return day
  }

  return <DotLine parts={[competition === 'KNVB Beker' ? 'Beker' : competition, day]} />
}
