import {
  Card,
  DataTable,
  Heading,
  ShortMatch,
  shortMatchPlace,
  type ShortMatchProps,
  tableLegend,
  Tag,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { homeFirst } from '@fansite/design-system/score'

import { DataLine, whateverChosen } from './DataLine'
import { ListLink } from './ListPage'
import { formatShortDay } from './match-format'
import { MatchThenDay } from './MatchThenDay'
import {
  hasRatingList,
  minimumMatches,
  minimumRatings,
  oldSourceLine,
  type PlayerRatings,
  type RatingMatch,
  shownMatches,
} from './player-ratings'

/** The id of the heading of the card, which the bar "Op deze pagina" links to. */
export const playerRatingsCardId = 'cijfers-van-supporters'

/** The dash a figure that we do not have shows: a figure we do not have is never a nought. */
const dash = '–'

/** The match as plain text, the row header behind what `ShortMatch` shows. */
const labelOf = ({ goalsAgainst, goalsFor, home, neutral, opponent, stadium }: ShortMatchProps) =>
  `${opponent}${shortMatchPlace({ home, neutral, stadium })} ${homeFirst(home, goalsFor, goalsAgainst).join('–')}`

/**
 * The card "Cijfers van de fans" on the page of a player (issue 1466): the table Per
 * seizoen, a list of matches, a legend and, for numbers of the old fansite, the source. The
 * list is "Laatste wedstrijden" for a player in the squad of the current season, and
 * "Beste wedstrijden" for every other one (#2728). The day of a match stands small and quiet
 * behind it (#2859). The page of a match is linked where the
 * address is known. With more matches than the card lists, it ends with a link to the page
 * with all of them (`allHref`, #2647). The card has the watermark of the Uitblinker (see
 * `Card`).
 */
export function PlayerRatingsCard({
  allHref,
  hasChoice = false,
  inSquadNow = false,
  matchHref,
  name,
  ratings,
}: {
  /** The address of the page with every rating of the player. */
  allHref: string
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  /** Whether he is in the squad of the current season, by the rule of the milestones. */
  inSquadNow?: boolean
  /** The address of the page of a match, or `undefined` when it has none. */
  matchHref: (match: RatingMatch) => string | undefined
  name: string
  ratings: PlayerRatings
}) {
  const labels = new Set<string>()
  const matches = shownMatches(ratings, inSquadNow)
  const title = inSquadNow ? 'Laatste wedstrijden' : 'Beste wedstrijden'
  const order = inSquadNow ? 'de nieuwste eerst' : 'het hoogste gemiddelde eerst'
  // A player who has left is read from his first season to his last (#2831).
  const seasons = inSquadNow ? ratings.seasons : ratings.seasons.toReversed()

  return (
    <Card aria-labelledby={playerRatingsCardId} game="uitblinker">
      <Heading id={playerRatingsCardId} level={2}>
        Cijfers van de fans
      </Heading>
      <Heading level={3}>Per seizoen</Heading>
      <DataTable
        caption={`De cijfers die fans ${name} per seizoen gaven, ${inSquadNow ? 'het nieuwste' : 'het oudste'} seizoen eerst`}
        columns={[
          'Seizoen',
          { abbreviation: 'W', name: 'Wedstrijden met cijfers' },
          { abbreviation: 'C', name: 'Aantal cijfers' },
          { abbreviation: 'Gem', key: true, name: 'Gemiddeld cijfer' },
        ]}
        contextRowHeaders
        rows={seasons.map(({ average, count, matches, season }) => ({
          cells: [matches ?? dash, count ?? dash, average],
          header: season,
        }))}
        // The seasons stand in their own order, by year.
        sortable={false}
      />
      {matches.length === 0 ? null : (
        <>
          <Heading level={3}>{title}</Heading>
          <DataTable
            appearance="text"
            caption={`${title} waarin ${name} een cijfer van de fans kreeg, ${order}`}
            columns={['Wedstrijd', { abbreviation: 'Gem', key: true, name: 'Gemiddeld cijfer', numeric: true }]}
            contextRowHeaders
            rows={matches.map((match) => {
              const label = labelOf(match.match)
              const day = formatShortDay(match.day)
              // A match text that is there twice gets its day in the link too.
              const twice = labels.has(label)

              labels.add(label)

              return {
                cells: [match.average],
                display: (
                  <>
                    <MatchThenDay date={match.day} day={day} named={twice} quiet>
                      <ShortMatch {...match.match} href={matchHref(match)} linkContext={twice ? day : undefined} />
                    </MatchThenDay>
                    {match.winner ? (
                      <>
                        {' '}
                        <Tag tone="uitblinker">Uitblinker</Tag>
                      </>
                    ) : null}
                  </>
                ),
                header: label,
                id: String(match.id),
              }
            })}
            // The matches stand in the order of the list: by day, or by average.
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
