import type { PublicMatch } from '@fansite/db/queries'

import { Card, DescriptionList, Heading, Link, PlayerName, Text, type TopScorersTableRow } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { Fragment, type ReactNode } from 'react'

import { minutesFactOf, type OriginFact, originFactOf, scorersFactOf } from './players-more'
import { crowdedLabel, isCrowded } from './players-top'
import { type ReportFigures } from './report-figures'
import { playerGoalsPath, playerPlayingTimePath, playerSquadsPath } from './season-page'
import { type SeasonSquad } from './season-squad'
import { seasonAddress } from './seasons'

/**
 * The card "Meer van 2026/27" of Spelers: for each theme page of the players with data of the
 * season, one fact and a link to the page of that theme for the same season. Selecties has no
 * season, so its link goes to the page. The anchor of its heading is for the bar "Op deze
 * pagina:". The facts count every match of the season, also where the page of the
 * theme has a switch of competition, and the last line says so. Without a theme there is no
 * card.
 */
export function PlayersMoreCard({
  current,
  figures,
  matches,
  season,
  squad,
}: {
  /** The season going on, such as "2026/27". */
  current: string
  /** The figures of the match reports of the season, or undefined if they could not be read. */
  figures: ReportFigures | undefined
  matches: PublicMatch[]
  season: string
  squad: SeasonSquad
}) {
  const scorers = scorersFactOf(matches)
  const minutes = minutesFactOf(figures)
  const origin = originFactOf(squad)
  const missing = [scorers?.missing, minutes?.missing].filter((sentence) => sentence !== undefined)
  const goalsHref = seasonAddress(playerGoalsPath, season, current)
  const timeHref = seasonAddress(playerPlayingTimePath, season, current)

  if (scorers === undefined && minutes === undefined && origin === undefined) {
    return null
  }

  return (
    <Card aria-labelledby="meer-van-het-seizoen" surface="soft">
      <Heading id="meer-van-het-seizoen" level={2}>
        {`Meer van ${season}`}
      </Heading>
      <DescriptionList stacked>
        {scorers === undefined ? null : (
          <DescriptionList.Item term="Doelpunten">
            {scorers.partly === undefined ? (
              <>
                {`${formatNumber(scorers.scorers)} ${scorers.scorers === 1 ? 'speler scoorde' : 'spelers scoorden'}, `}
                {isCrowded(scorers.place) ? `${scorers.place.players.length} van hen` : <Names place={scorers.place} />}
                {` ${formatNumber(scorers.goals)} keer. `}
              </>
            ) : (
              `${scorers.partly} `
            )}
            <Link href={goalsHref}>{`Naar Doelpunten ${season}`}</Link>
          </DescriptionList.Item>
        )}
        {minutes === undefined ? null : (
          <DescriptionList.Item term="Speeltijd">
            {'De meeste minuten: '}
            <Names place={minutes.place} />
            {`, ${formatNumber(minutes.minutes)}. `}
            <Link href={timeHref}>{`Naar Speeltijd ${season}`}</Link>
          </DescriptionList.Item>
        )}
        {origin === undefined ? null : (
          <DescriptionList.Item term="Selecties">
            {`${season === current ? 'Dit seizoen' : `In ${season}`}: ${originSentence(origin)}. `}
            <Link href={playerSquadsPath}>Naar Selecties</Link>
          </DescriptionList.Item>
        )}
      </DescriptionList>
      <Text appearance="meta">{['Alle wedstrijden van het seizoen.', ...missing].join(' ')}</Text>
    </Card>
  )
}

/** "14 van 29 spelers buitenlands". */
const originSentence = ({ foreign, known }: OriginFact) =>
  `${formatNumber(foreign)} van ${formatNumber(known)} ${known === 1 ? 'speler' : 'spelers'} buitenlands`

/**
 * The player or players of a place, each a link to the page of the player where there is one:
 * "Naam", or "Naam en Naam". A place of three or more players is a number instead, as on the
 * small cards ("4 spelers"); the sentence of the scorers says "4 van hen" for it.
 */
function Names({ place }: { place: TopScorersTableRow }): ReactNode {
  if (isCrowded(place)) {
    return crowdedLabel(place)
  }

  return place.players.map((player, index) => (
    <Fragment key={player.id}>
      {index === 0 ? null : ' en '}
      <PlayerName givenName={player.givenName} href={player.href} surname={player.surname} />
    </Fragment>
  ))
}
