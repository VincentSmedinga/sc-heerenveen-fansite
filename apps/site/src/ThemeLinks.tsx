import type { PublicMatch } from '@fansite/db/queries'

import { seasonOf } from '@fansite/db/season'
import { Card, CardLink, DescriptionList, Heading, Link, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { allTimeHeading, allTimePath } from './alltime-eredivisie'
import { type CompetitionChoice, competitionQuery } from './competition'
import {
  attendanceOf,
  attendanceRecordsOf,
  cleanSheetsOf,
  extremesOf,
  homeAwayOf,
  type HomeAwayTally,
  type ScoredMatch,
} from './matches'
import { opponentsPath } from './opponents'
import { playerGoalsOf } from './player-goals'
import { seasonCupFact, seasonEuropeFact } from './season-cup-europe'
import { aroundPath, cupPath, europePath, goalsPath, playerGoalsPath, resultsPath } from './season-page'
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

/** The themes of "Meer van …" without a page of a season. */
const allSeasonsOnly: readonly string[] = [cupPath, europePath]

/**
 * The card "Eredivisie sinds 1990/91" of Historie (#2044): our place when the final standings
 * of our Eredivisie seasons are added up, and the way to the page with the whole ranking. It
 * counts the Eredivisie alone, whatever competition the page has, as the card Mijlpalen does.
 */
export function AllTimeEredivisieLinkCard({ clubs, place, points }: { clubs: number; place: number; points: number }) {
  return (
    <LinkCard
      heading={allTimeHeading}
      href={allTimePath}
      id="all-time-eredivisie-heading"
      link="Naar de ranglijst"
      surface="default"
    >
      {`Van de ${formatNumber(clubs)} clubs staan we ${place}e, met ${formatNumber(points)} punten.`}
    </LinkCard>
  )
}

/**
 * The card "Meer van 2025/26" of Seizoen: for each theme with data of the season, a link to
 * its page of that season and one fact. Beker and Europa have no page of a season, so their
 * links go to the page as it is. The facts count every match, while cards beside it count the
 * league and the page has no switch, so its last line says so, as that of Reeksen does.
 * Without such a theme there is no card.
 */
export function MoreOfSeasonCard({ matches, now, season }: { matches: PublicMatch[]; now: Date; season: string }) {
  const facts = seasonFactsOf(matches, season, season === seasonOf(now))

  return facts.length === 0 ? null : (
    <Card aria-labelledby="more-of-season-heading" surface="soft">
      <Heading id="more-of-season-heading" level={2}>
        {`Meer van ${season}`}
      </Heading>
      <DescriptionList stacked>
        {facts.map(({ fact, path, theme }) => (
          <DescriptionList.Item
            key={theme}
            term={
              <Link href={allSeasonsOnly.includes(path) ? path : seasonAddress(path, season, seasonOf(now))}>
                {theme}
              </Link>
            }
          >
            {fact}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
      <Text appearance="meta">Alle wedstrijden van het seizoen</Text>
    </Card>
  )
}

/** The card "Tegen wie?" of Resultaten: the way to Tegenstanders, with the same choice. */
export function OpponentsLinkCard({ competition }: { competition: CompetitionChoice }) {
  return (
    <LinkCard
      heading="Tegen wie?"
      href={`${opponentsPath}${competitionQuery(competition)}`}
      id="opponents-link-heading"
      link="Naar Tegenstanders"
    >
      Het makkelijkst, het moeilijkst en elke club apart.
    </LinkCard>
  )
}

/**
 * What the line of Doelpunten of Spelers says about `matches`, those of all seasons: the goals
 * of the players in the matches of the choice and how many players scored them, as the key
 * figures of the page of all seasons count them. Undefined without a goal.
 */
export function playerGoalsSince(matches: readonly ScoredMatch[], choice: CompetitionChoice) {
  const { goals, scorers } = playerGoalsOf(matches, choice)

  return goals === 0
    ? undefined
    : `${formatNumber(goals)} ${goals === 1 ? 'doelpunt' : 'doelpunten'} van ${formatNumber(scorers)} ${scorers === 1 ? 'speler' : 'spelers'}`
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
      id="records-link-heading"
      link="Naar de records van alle seizoenen"
      surface="default"
    >
      De grootste overwinning, de langste reeks, de meeste doelpunten.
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
      href={`${address}${competitionQuery(competition)}`}
      id="scorers-link-heading"
      link="Naar de doelpuntenmakers"
    >
      {season === undefined
        ? `De topscorers sinds ${since}.`
        : `De doelpuntenmakers van ${season}, met de hattricks en de strafschoppen.`}
    </LinkCard>
  )
}

/**
 * The themes of "Meer van …" with a fact of the season, from every match of it, counted as the
 * cards on the page of the theme count it. A theme without data of the season is left out.
 * `current` is whether it is the season going on.
 */
export function seasonFactsOf(matches: PublicMatch[], season: string, current: boolean) {
  const { away, home, total } = homeAwayOf(matches, 'all')
  const { biggestWin } = extremesOf(matches, 'all')
  const { average } = attendanceOf(matches)
  // A win has both scores, and our goals come first.
  const win =
    biggestWin === undefined
      ? ''
      : `. Grootste zege: ${formatNumber(biggestWin.goalsFor ?? 0)}–${formatNumber(biggestWin.goalsAgainst ?? 0)}`
  const goals = `${formatNumber(total.goalsFor)} voor, ${formatNumber(total.goalsAgainst)} tegen`
  const cleanSheets = `${formatNumber(cleanSheetsOf(matches).matches.length)} keer de nul gehouden`
  const results =
    total.played === 0
      ? []
      : [
          { fact: `Thuis ${recordOf(home)}, uit ${recordOf(away)}${win}`, path: resultsPath, theme: 'Resultaten' },
          { fact: `${goals}. ${cleanSheets}`, path: goalsPath, theme: 'Doelpunten' },
        ]
  const around =
    average === undefined ? [] : [{ fact: `Gemiddeld ${visitors(average)} thuis`, path: aroundPath, theme: 'Rondom' }]

  const cupFact = seasonCupFact(matches, season, current)
  const cup = cupFact === undefined ? [] : [{ fact: cupFact, path: cupPath, theme: 'Beker' }]
  const europeFact = seasonEuropeFact(matches, season)
  const europe = europeFact === undefined ? [] : [{ fact: europeFact, path: europePath, theme: 'Europa' }]

  return [...results, ...around, ...cup, ...europe]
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
  path: typeof aroundPath | typeof goalsPath | typeof playerGoalsPath | typeof resultsPath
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
