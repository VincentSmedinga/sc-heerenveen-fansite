import type { PublicMatch } from '@fansite/db/queries'

import { seasonOf } from '@fansite/db/season'
import { Card, CardLink, Heading, Link, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { aroundPath, goalsPath } from './season-page'

import { type CompetitionChoice, competitionQuery } from './competition'
import { attendanceRecordsOf, homeAwayOf, type HomeAwayTally } from './matches'
import { scorersCard } from './matchShortcuts'
import { opponentsPath } from './opponents'
import { playerGoalsPath, resultsPath } from './season-page'
import { allSeasonsAddress, seasonAddress } from './seasons'

/**
 * The ways from one theme page of Wedstrijden to the next (see ThemePage): the line "Sinds
 * 1990/91" under the key figures of a season, and the cards with a link at the end of a side
 * column. The cards have no anchor and no image to share: they show the way and are no figure
 * to link to.
 */

/** Won, drawn and lost, such as `580–320–500`. */
const recordOf = ({ drawn, lost, won }: HomeAwayTally) =>
  `${formatNumber(won)}–${formatNumber(drawn)}–${formatNumber(lost)}`

/** The matches of a tally, such as `in 1.400 wedstrijden`. */
const inMatches = ({ played }: HomeAwayTally) =>
  `in ${formatNumber(played)} ${played === 1 ? 'wedstrijd' : 'wedstrijden'}`

/** An average crowd, such as `15.000 toeschouwers`. */
const visitors = (average: number) => `${formatNumber(average)} ${average === 1 ? 'toeschouwer' : 'toeschouwers'}`

/**
 * What the line of Rondom says about `matches`, those of all seasons: the average number of
 * visitors of the home matches of the choice, as the page of all seasons counts it. Undefined
 * without such a number.
 */
export function aroundSince(matches: PublicMatch[], choice: CompetitionChoice) {
  const { average } = attendanceRecordsOf(matches, choice)

  return average === undefined ? undefined : `gemiddeld ${visitors(average)} thuis`
}

/**
 * What the line of Doelpunten says about `matches`, those of all seasons: our goals and those
 * of the opponents in the matches of the choice. Undefined without a played match.
 */
export function goalsSince(matches: PublicMatch[], choice: CompetitionChoice) {
  const { total } = homeAwayOf(matches, choice)

  return total.played === 0
    ? undefined
    : `${formatNumber(total.goalsFor)}–${formatNumber(total.goalsAgainst)} ${inMatches(total)}`
}

/**
 * The line under the key figures of Doelpunten of Spelers for all seasons, which goes the other
 * way than `sinceLine`: it says where the figures start and links to the page of `current`, the
 * season going on, with the same choice of competition. `since` is the first season we have
 * matches of.
 */
export function latestSeasonLine({
  competition,
  current,
  since,
}: {
  competition: CompetitionChoice
  current: string
  since: string
}) {
  return (
    <Text>
      {`Sinds ${since}, het eerste seizoen waarvan we wedstrijden hebben. `}
      <Link href={`${seasonAddress(playerGoalsPath, current, current)}${competitionQuery(competition)}`}>
        {`Naar ${current}`}
      </Link>
    </Text>
  )
}

/** The card "Tegen wie?" of Resultaten: the way to Tegenstanders, with the same choice. */
export function OpponentsLinkCard({ competition }: { competition: CompetitionChoice }) {
  return (
    <LinkCard
      heading="Tegen wie?"
      href={`${opponentsPath}${competitionQuery(competition)}`}
      id="tegen-wie"
      link="Naar Tegenstanders"
    >
      Het makkelijkst, het moeilijkst en elke club apart.
    </LinkCard>
  )
}

/**
 * The card "Records" of Historie: the way to the card Records of Resultaten of all seasons,
 * with the same choice. It is white, as the column it stands in.
 */
export function RecordsLinkCard({ competition }: { competition: CompetitionChoice }) {
  return (
    <LinkCard
      heading="Records"
      href={`${allSeasonsAddress(resultsPath)}${competitionQuery(competition)}#records`}
      id="records"
      link="Naar de records van alle seizoenen"
      surface="default"
    >
      De grootste zege, de langste reeks, de meeste doelpunten.
    </LinkCard>
  )
}

/**
 * What the line of Resultaten says about `matches`, those of all seasons: how many matches of
 * the choice we won, drew and lost. Undefined without a played match.
 */
export function resultsSince(matches: PublicMatch[], choice: CompetitionChoice) {
  const { total } = homeAwayOf(matches, choice)

  return total.played === 0 ? undefined : `${recordOf(total)} ${inMatches(total)}`
}

/**
 * The card "Wie scoorden?" of Doelpunten: the way to Doelpunten of the players, of the season
 * of the page or, without `season`, of all seasons since `since`, with the same choice.
 */
export function ScorersLinkCard({
  competition,
  now,
  season,
  since,
}: {
  competition: CompetitionChoice
} & ({ now: Date; season: string; since?: never } | { now?: never; season?: never; since: string })) {
  const address =
    season === undefined ? allSeasonsAddress(playerGoalsPath) : seasonAddress(playerGoalsPath, season, seasonOf(now))

  return (
    <LinkCard
      heading="Wie scoorden?"
      href={`${address}${competitionQuery(competition)}#${scorersCard.id}`}
      id="wie-scoorden"
      link="Naar de doelpuntenmakers"
    >
      {season === undefined
        ? `De doelpuntenmakers sinds ${since}.`
        : `De doelpuntenmakers van ${season}, met de hattricks en de strafschoppen.`}
    </LinkCard>
  )
}

/**
 * The line under the key figures of a theme page of a season, which puts the season next to all
 * seasons: "Sinds 1990/91: … Toon alle seizoenen". The link goes to all seasons of the theme at
 * `path`, with the same choice of competition. Without a `fact` there is nothing to say, and no
 * line. `since` is the first season we have matches of.
 */
export function sinceLine({
  competition,
  fact,
  path,
  since,
}: {
  competition: CompetitionChoice
  fact: string | undefined
  path: typeof aroundPath | typeof goalsPath | typeof resultsPath
  since: string
}) {
  return fact === undefined ? undefined : (
    <Text>
      {`Sinds ${since}: ${fact}. `}
      <Link href={`${allSeasonsAddress(path)}${competitionQuery(competition)}`}>Toon alle seizoenen</Link>
    </Text>
  )
}

/** A card with a link: a heading, one sentence and the link, which says where it goes. */
function LinkCard({
  children,
  heading,
  href,
  id,
  link,
  surface = 'soft',
}: {
  children: string
  heading: string
  href: string
  /** The id of the heading, which names the card. It is no anchor that we publish. */
  id: string
  link: string
  surface?: 'default' | 'soft'
}) {
  return (
    <Card aria-labelledby={id} surface={surface}>
      <Heading id={id} level={2}>
        {heading}
      </Heading>
      <Text>{children}</Text>
      <CardLink href={href}>{link}</CardLink>
    </Card>
  )
}
