import type { PublicMatch } from '@fansite/db/queries'

import {
  BarList,
  Card,
  CardLink,
  Heading,
  JoinedNames,
  PlayerName,
  Strong,
  Text,
  type TopScorersTableRow,
} from '@fansite/design-system'

import { allPlayersCardLinks } from './all-players-table'
import { CleanSheetList } from './CleanSheetList'
import { DataLine } from './DataLine'
import { cleanSheetsOf, partlyKnownScorers, scorersByPlace, topScorersOf } from './matches'
import { cleanSheetsSentence, crowdedLabel, firstPlaces, isCrowded } from './players-top'
import {
  maxMinutesSentence,
  partlyKnownAssists,
  rankedPlaces,
  type RecordFigures,
  unknownMinutesNote,
  withPlayingTimeShares,
} from './record-figures'

// The four small cards of the page Spelers (#1286): the top of the season in a few lines each.
// Doelpuntenmakers ends with a link to the large card of the same figures, Assists and Minuten
// with a link to the table of all players, sorted on theirs (#2588); De nul gehouden lists all
// its matches instead (#2002). They count all the competitions and take their numbers from the
// same functions as the large cards, so the numbers agree.

/**
 * The rows of a ranked card: the names of a place or how many share it, and the number, or the
 * text of the place where it has one, such as a share of the playing time.
 */
const barRowsOf = (places: readonly TopScorersTableRow[]) =>
  places.map((place) => ({
    label: isCrowded(place) ? (
      crowdedLabel(place)
    ) : (
      <JoinedNames
        names={place.players.map((player) => ({
          key: player.id,
          name: <PlayerName givenName={player.givenName} href={player.href} surname={player.surname} />,
        }))}
      />
    ),
    text: place.text,
    value: place.goals,
  }))

/**
 * The card De nul gehouden: the sentence with the number of times in bold, and under it all the
 * clean sheets of the season in one list, as on the large card on the theme page Doelpunten
 * (`CleanSheetList`). It has no link to that card: the list is the whole
 * season already. It is there once a match is played, also with zero.
 */
export function CleanSheetsShortCard({
  matches,
  over,
  recordAddresses,
}: {
  matches: PublicMatch[]
  /** The season when it is over, such as "2025/26"; the current one has none. */
  over?: string | undefined
  /** The addresses of the pages of the matches of the season, by `<competition>|<round>`. */
  recordAddresses?: ReadonlyMap<string, string> | undefined
}) {
  const { matches: sheets, played } = cleanSheetsOf(matches, 'all')

  if (played === 0) {
    return null
  }

  const { count, rest } = cleanSheetsSentence({ played, sheets: sheets.length }, over)

  return (
    <Card aria-labelledby="kort-de-nul-gehouden" surface="soft">
      <Heading id="kort-de-nul-gehouden" level={2}>
        De nul gehouden
      </Heading>
      <Text>
        {count === undefined ? null : (
          <>
            <Strong>{count}</Strong>{' '}
          </>
        )}
        {rest}
      </Text>
      {sheets.length === 0 ? null : (
        <CleanSheetList id="kort-de-nul-gehouden" recordAddresses={recordAddresses} sheets={sheets} />
      )}
    </Card>
  )
}

/**
 * The card Assists or Minuten: the first three places, and no card without a number. Minuten
 * shows each place as a share of the most minutes a player could have played (#1998).
 */
export function RecordShortCard({
  figure,
  figures,
  href,
  over,
}: {
  figure: 'assists' | 'minutes'
  figures: RecordFigures
  href: string
  /** The season when it is over, such as "2025/26", which the sentence of Assists names. */
  over?: string | undefined
}) {
  const { rows, total } = rankedPlaces(figures.players, figure, false)

  if (total === 0) {
    return null
  }

  // Under the limit the card says what we know in place of the first three, without a link to
  // a list that is not there (#2609). The card of the page counts all competitions.
  const partly = figure === 'assists' ? partlyKnownAssists(figures, { over }) : undefined

  if (partly !== undefined) {
    return (
      <Card aria-labelledby="kort-assists" surface="soft">
        <Heading id="kort-assists" level={2}>
          Assists
        </Heading>
        <Text>{partly}</Text>
      </Card>
    )
  }

  return figure === 'assists' ? (
    <RankedCard
      heading="Assists"
      href={href}
      id="kort-assists"
      linkText={allPlayersCardLinks.assists.text}
      places={rows}
    />
  ) : (
    <RankedCard
      heading="Minuten"
      href={href}
      id="kort-minuten"
      linkText={allPlayersCardLinks.minutes.text}
      note={[maxMinutesSentence(figures), unknownMinutesNote(figures.players)].filter(Boolean).join(' ')}
      places={withPlayingTimeShares(rows, figures.maxMinutes)}
      whole={figures.maxMinutes}
    />
  )
}

/**
 * The card Doelpuntenmakers: the first three places of the goal scorers of the season, or for a
 * season whose scorers we know too few of, the sentence that says how many (#2610).
 */
export function TopScorersShortCard({ href, matches }: { href: string; matches: PublicMatch[] }) {
  const places = scorersByPlace(topScorersOf(matches, 'all'))
  const partly = partlyKnownScorers(matches)

  if (places.length > 0 && partly !== undefined) {
    return (
      <Card aria-labelledby="kort-doelpuntenmakers" surface="soft">
        <Heading id="kort-doelpuntenmakers" level={2}>
          Doelpuntenmakers
        </Heading>
        <Text>{partly}</Text>
        <CardLink href={href}>Alle doelpuntenmakers</CardLink>
      </Card>
    )
  }

  return places.length === 0 ? null : (
    <RankedCard
      heading="Doelpuntenmakers"
      href={href}
      id="kort-doelpuntenmakers"
      linkText="Alle doelpuntenmakers"
      places={places}
    />
  )
}

/**
 * A card with the first three places of a figure: a line a place, with the name or names, the
 * number and a bar, and the link to more of it. Without a `whole` the bars are only there
 * when the numbers differ enough. The places
 * are those of the large card, so a place with several players is one line.
 */
function RankedCard({
  heading,
  href,
  id,
  linkText,
  note,
  places,
  whole,
}: {
  heading: string
  href: string
  id: string
  linkText: string
  /** A line under the list that says what the numbers are measured against. */
  note?: string
  places: readonly TopScorersTableRow[]
  /** The number a full bar stands for, such as all the minutes (#2784). */
  whole?: number
}) {
  return (
    <Card aria-labelledby={id} surface="soft">
      <Heading id={id} level={2}>
        {heading}
      </Heading>
      <BarList
        aria-label={heading}
        ranking
        rows={barRowsOf(firstPlaces(places))}
        wide
        {...(whole === undefined ? {} : { whole })}
      />
      <DataLine missing={[note]} />
      <CardLink href={href}>{linkText}</CardLink>
    </Card>
  )
}
