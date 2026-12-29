import {
  Card,
  CardColumns,
  CardLink,
  DataTable,
  Heading,
  ShowAll,
  tableLegend,
  Text,
  Winner,
} from '@fansite/design-system'

import { DataLine } from './DataLine'
import { yearWinnersPath } from './fans-paths'
import { bestSeasons, type RankedPlayer, ratingsLine, type YearWinner } from './fans/season-ratings'
import { gradeText, minimumMatches, minimumRatings, oldSourceLine } from './player-ratings'

/** The dash a figure that we do not have shows: a figure we do not have is never a nought. */
const dash = '–'

/** How many players of the ranking show at once; a button shows the rest. */
export const shownPlayers = 5

/**
 * The card "Cijfers van de fans" on Spelers › Cijfers (issue 1474): the players of a season
 * from the highest season rating down, the first five at once and the rest on a button
 * (issues 1647 and 1690), with the link to the Uitblinkers of the year. The card
 * has the watermark of the Uitblinker (see `Card`). It is about the season of the page (issue
 * 1691). A season without a player that counts says so instead of showing an empty table.
 */
export function SeasonRankingCard({
  current,
  limits = [],
  oldSource,
  rows,
  season,
  seasonOnly,
}: {
  /** Whether it is the running season, which has no ratings yet when `rows` is empty. */
  current: boolean
  /** What the ratings count, in the line about the data under the table. */
  limits?: readonly string[]
  /** Whether the numbers come from the old fansite, so the source stands under them. */
  oldSource: boolean
  rows: readonly RankedPlayer[]
  season: string
  /** Whether a row has only a season rating, so the legend says so. */
  seasonOnly: boolean
}) {
  return (
    <Card aria-labelledby="cijfers-van-supporters" game="uitblinker">
      <Heading id="cijfers-van-supporters" level={2}>
        Cijfers van de fans
      </Heading>
      {rows.length === 0 ? (
        <Text>{current ? noRatingsYet : noElection(season)}</Text>
      ) : (
        <>
          <ShowAll moreLabel={`Toon alle ${rows.length} spelers`} shown={shownPlayers} total={rows.length}>
            <DataTable
              caption={`Seizoen ${season}, de spelers van hoog naar laag op seizoencijfer`}
              columns={[
                'Speler',
                { abbreviation: 'W', name: 'Wedstrijden met cijfers' },
                { abbreviation: 'Gem', key: true, name: 'Gemiddeld cijfer' },
              ]}
              legend={
                <>
                  {tableLegend([
                    { abbreviation: 'W:', name: `wedstrijden met ${minimumRatings} cijfers of meer` },
                    { abbreviation: 'Gem:', name: 'gemiddelde van alle cijfers van het seizoen' },
                  ])}
                  {`Een speler staat er vanaf ${minimumMatches} wedstrijden.`}
                  {seasonOnly ? ' Een streepje: van dat seizoen is alleen het seizoencijfer bekend.' : ''}
                </>
              }
              rows={rows.map((row) => ({
                cells: [row.matches ?? dash, gradeText(row.average)],
                header: row.name,
                position: row.place,
              }))}
              // The players stand in the order of the ranking, from the highest rating down.
              sortable={false}
            />
          </ShowAll>
          <DataLine limits={limits} />
        </>
      )}
      {oldSource ? <Text appearance="meta">{oldSourceLine}</Text> : null}
      <CardLink href={yearWinnersPath}>Útblinker van het jaar</CardLink>
    </Card>
  )
}

/** What stands instead of the table in the running season while nobody counts yet. */
export const noRatingsYet = 'Dit seizoen zijn er nog geen cijfers.'

/** What stands instead of the table in an earlier season without ratings. */
export const noElection = (season: string) => `Geen verkiezing in ${season}`

/** The text that stands for a season that has no Uitblinker of the year yet. */
export const afterTheSeason = 'Na het seizoen'

/** What stands instead of the table while no season has an Uitblinker. */
export const noYearWinners = 'Nog geen útblinkers.'

/** The source line under the list of the Uitblinkers of the year. */
export const yearWinnersSource = 'Tot 2006/07: cijfers van bezoekers van de Fansite.'

/** The id of the heading of the card of a season, so the card can name itself. */
const seasonHeadingId = (season: string) => `uitblinker-${season.replace('/', '-')}`

/**
 * The cards on the page "Uitblinker van het jaar" (issue 1613): one card for each season, the
 * newest first, with the mark for the winner or for both players on an equal rating. The
 * running season has a card without a mark that says "Na het seizoen" until it is over. The
 * card of the best season of all is soft, and its winners are the "Útblinker van de útblinkers"
 * (issue 1667), with gold beams round the mark. The Uitblinker is named in text, so no colour
 * carries it. Without a season there is one card that says so.
 */
export function YearWinnerCards({ winners }: { winners: readonly YearWinner[] }) {
  if (winners.length === 0) {
    return (
      <Card aria-labelledby="uitblinkers-van-het-jaar" game="uitblinker">
        <Heading id="uitblinkers-van-het-jaar" level={2}>
          Útblinkers van het jaar
        </Heading>
        <Text>{noYearWinners}</Text>
      </Card>
    )
  }

  const best = bestSeasons(winners)

  return (
    <CardColumns>
      {winners.map((winner) => (
        <Card
          aria-labelledby={seasonHeadingId(winner.season)}
          game="uitblinker"
          key={winner.season}
          surface={best.has(winner.season) ? 'soft' : 'default'}
        >
          <Heading id={seasonHeadingId(winner.season)} level={2}>
            {`Seizoen ${winner.season}`}
          </Heading>
          {winner.average === undefined ? (
            <Text>{afterTheSeason}</Text>
          ) : (
            // On an equal rating both players are the winner.
            winner.players.map((player, index) => (
              <Winner
                average={gradeText(winner.average as number)}
                gold={best.has(winner.season)}
                key={`${index}-${player.name}`}
                label={best.has(winner.season) ? 'Útblinker van de útblinkers' : 'Útblinker van het jaar'}
                line={ratingsLine(player.ratings)}
                name={player.name}
              />
            ))
          )}
        </Card>
      ))}
    </CardColumns>
  )
}
