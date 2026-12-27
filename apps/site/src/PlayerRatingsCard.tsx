import {
  Card,
  DataTable,
  Heading,
  ShortMatch,
  type ShortMatchProps,
  tableLegend,
  Tag,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { homeFirst } from '@fansite/design-system/score'

import { DataLine, whateverChosen } from './DataLine'
import { ListLink } from './ListPage'
import { hasRatingList, minimumMatches, minimumRatings, oldSourceLine, type PlayerRatings } from './player-ratings'

/** The id of the heading of the card, which the bar "Op deze pagina" links to. */
export const playerRatingsCardId = 'cijfers-van-supporters'

/** The dash a figure that we do not have shows: a figure we do not have is never a nought. */
const dash = '–'

/** The match as plain text, the row header behind what `ShortMatch` shows. */
const labelOf = ({ goalsAgainst, goalsFor, home, neutral, opponent }: ShortMatchProps) =>
  `${opponent} ${neutral ? 'neutraal' : home ? 'thuis' : 'uit'} ${homeFirst(home, goalsFor, goalsAgainst).join('–')}`

/**
 * The card "Cijfers van de fans" on the page of a player (issue 1466): the table Per
 * seizoen, the table De laatste wedstrijden, a legend and, for numbers of the old fansite, the
 * source. The page of a match is linked where the address is known. With more matches than the
 * card lists, it ends with a link to the page with all of them (`allHref`, #2647). The card has
 * the watermark of the Uitblinker (see `Card`).
 */
export function PlayerRatingsCard({
  allHref,
  hasChoice = false,
  matchHref,
  name,
  ratings,
}: {
  /** The address of the page with every rating of the player. */
  allHref: string
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  /** The address of the page of a match, or `undefined` when it has none. */
  matchHref: (match: PlayerRatings['last'][number]) => string | undefined
  name: string
  ratings: PlayerRatings
}) {
  const labels = new Set<string>()

  return (
    <Card aria-labelledby={playerRatingsCardId} game="uitblinker">
      <Heading id={playerRatingsCardId} level={2}>
        Cijfers van de fans
      </Heading>
      <Heading level={3}>Per seizoen</Heading>
      <DataTable
        caption={`De cijfers die fans ${name} per seizoen gaven, het nieuwste seizoen eerst`}
        columns={[
          'Seizoen',
          { abbreviation: 'W', name: 'Wedstrijden met cijfers' },
          { abbreviation: 'C', name: 'Aantal cijfers' },
          { abbreviation: 'Gem', key: true, name: 'Gemiddeld cijfer' },
        ]}
        rows={ratings.seasons.map(({ average, count, matches, season }) => ({
          cells: [matches ?? dash, count ?? dash, average],
          header: season,
        }))}
        // The seasons stand in their own order, the newest first.
        sortable={false}
      />
      {ratings.last.length === 0 ? null : (
        <>
          <Heading level={3}>De laatste wedstrijden</Heading>
          <DataTable
            appearance="text"
            caption={`De laatste wedstrijden waarin ${name} een cijfer van de fans kreeg, de nieuwste eerst`}
            columns={[
              'Wedstrijd',
              { abbreviation: 'Gem', name: 'Gemiddeld cijfer', numeric: true },
              { fold: true, name: 'Uitblinker' },
            ]}
            rows={ratings.last.map((match) => {
              const label = labelOf(match.match)
              // A match text that is there twice gets its round, in the link too.
              const twice = labels.has(label)

              labels.add(label)

              return {
                cells: [match.average, match.winner ? <Tag tone="highlight">Uitblinker</Tag> : ''],
                display: (
                  <ShortMatch {...match.match} href={matchHref(match)} linkContext={twice ? match.round : undefined} />
                ),
                header: label,
                id: String(match.id),
                ...(twice ? { secondary: match.round } : {}),
              }
            })}
            // The matches stand in the order of the day, the newest first.
            sortable={false}
          />
        </>
      )}
      <Text appearance="meta">
        {tableLegend([
          { abbreviation: 'W:', name: `wedstrijden met ${minimumRatings} cijfers of meer` },
          { abbreviation: 'C:', name: 'aantal cijfers' },
          { abbreviation: 'Gem:', name: 'gemiddelde van alle cijfers' },
        ])}
        {`Een seizoen staat er vanaf ${minimumMatches} wedstrijden.`}
        {ratings.seasonOnly ? ` Een streepje: van dat seizoen is alleen het seizoencijfer bekend.` : ''}
      </Text>
      <DataLine limits={hasChoice ? whateverChosen('alle competities') : []} />
      {ratings.oldSource ? <Text appearance="meta">{oldSourceLine}</Text> : null}
      {hasRatingList(ratings) ? (
        <ListLink competition="all" path={allHref}>
          {`Alle ${formatNumber(ratings.total)} wedstrijden met cijfers`}
        </ListLink>
      ) : null}
    </Card>
  )
}
