import type { RecordedPlayerName } from '@fansite/db/match-records'

import {
  Card,
  CardLink,
  DataTable,
  type DataTableRow,
  DescriptionList,
  GameHeading,
  PlayerName,
  ShowAll,
  tableLegend,
  Text,
  Winner,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { cacheFor, cacheForKey } from '#src/cache'
import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { ForScreenReaders } from '#src/fans/ForScreenReaders'
import {
  coachCandidate,
  fansMatchRatings,
  loadRunningRatings,
  type MatchRatings,
  oldMatchRatings,
  orderRatings,
  type RatedPlayer,
  ratingMinimum,
  supportersIn,
  type Uitblinker,
} from '#src/fans/match-ratings'
import { closingText, coachRow, findRatingWindow, ratingPath } from '#src/fans/rating'
import { nameOfPlayer } from '#src/record-view'

// The card Uitblinker on the page of a match: for an old match (issue 1467) the ratings that
// visitors of the old fansite gave, for a new one (issue 1472) what supporters gave, with the
// Uitblinker of the match with the mark of an Uitblinker. The card is the same for every
// visitor: while the window is open it has only the count, and the averages come when it
// closes.

/** A grade with a decimal comma: `7,8`. */
export const gradeText = (value: number) => value.toFixed(1).replace('.', ',')

/** What the card of a new match says: the averages once the window closed, or the count. */
export type NewMatchRatings =
  { closesAt: Date; state: 'open'; supporters: number } | { ratings: MatchRatings; state: 'closed' }

/** The ratings of an old match. */
export async function loadOldMatchRatings(match: { id: number }): Promise<MatchRatings | undefined> {
  return oldMatchRatings(match.id)
}

/**
 * The card Uitblinker of an old match: the heading with "Van de fans" beside it, the short form
 * of the ratings (`ShortRatings`) and the source.
 */
export function OldMatchRatingsCard({
  names,
  ratings,
}: {
  names: ReadonlyMap<number, RecordedPlayerName>
  ratings: MatchRatings
}) {
  return (
    <Card aria-labelledby="uitblinker-supporters" game="uitblinker">
      <GameHeading id="uitblinker-supporters" level={2} meta="Van de fans">
        Útblinker
      </GameHeading>
      <ShortRatings names={names} ratings={ratings} />
      <Text appearance="meta">Cijfers van bezoekers van de Fansite, 2001 tot 2007.</Text>
    </Card>
  )
}

/** The number of supporters who rated, without a full stop: "31 fans gaven cijfers". */
export const supportersText = (count: number, already = false) =>
  `${count === 1 ? '1 fan gaf' : `${formatNumber(count)} fans gaven`}${already ? ' al' : ''} cijfers`

/**
 * The card Uitblinker of a new match. Once the window is closed: the short form of the ratings
 * and the number of supporters, and with fewer than five supporters only the number. While it
 * is open: the number, when the result comes, and the way to give the grades.
 */
export function NewMatchRatingsCard({
  data,
  names,
}: {
  data: NewMatchRatings
  names: ReadonlyMap<number, RecordedPlayerName>
}) {
  return (
    <Card aria-labelledby="uitblinker-supporters" game="uitblinker">
      <GameHeading id="uitblinker-supporters" level={2} meta="Van de fans">
        Útblinker
      </GameHeading>
      {data.state === 'open' ? (
        <>
          <Text>
            {supportersText(data.supporters, true)}. De uitslag staat hier vanaf {closingText(data.closesAt)}.
          </Text>
          <CardLink href={ratingPath}>Geef je cijfers</CardLink>
        </>
      ) : (
        <>
          {data.ratings.supporters < ratingMinimum ? null : <ShortRatings names={names} ratings={data.ratings} />}
          <Text appearance="meta">{supportersText(data.ratings.supporters)}.</Text>
        </>
      )}
    </Card>
  )
}

/** The number of players under the Uitblinker on the page of a match. */
const runnersUpShown = 2

/**
 * The Uitblinker of a match with the mark, and under it the table of the players, for the page
 * of the game. `names` gives the players their name as the record writes it; without it the
 * name stands as it is.
 */
export function RatingsTable({
  names,
  ratings,
}: {
  names?: ReadonlyMap<number, RecordedPlayerName> | undefined
  ratings: MatchRatings
}) {
  const { winner } = ratings

  return (
    <>
      {winner === undefined ? null : (
        <Winner
          average={gradeText(winner.average)}
          label="Uitblinker van de wedstrijd"
          line={`Gemiddelde van ${formatNumber(winner.count)} cijfers`}
          name={winner.name}
        />
      )}
      <RatingsData names={names} ratings={ratings} />
    </>
  )
}

/**
 * The table of the players with their average and the number of ratings, in the order of
 * `ratings`. A player with fewer than `ratingMinimum` ratings has no average.
 */
function RatingsData({
  names,
  ratings,
}: {
  names: ReadonlyMap<number, RecordedPlayerName> | undefined
  ratings: MatchRatings
}) {
  const { coach, players, winner } = ratings

  return (
    <DataTable
      caption="Cijfers van de fans per speler"
      columns={['Speler', { key: true, name: 'Gem' }, { name: 'Cijfers' }]}
      legend={tableLegend([{ abbreviation: 'Gem', name: 'gemiddeld cijfer' }])}
      rows={[
        ...players.map((player) => rowOf(player, winner, names)),
        // The head coach is the last row, as the total row, also when he is the winner.
        ...(coach === undefined
          ? []
          : [
              {
                cells: [averageText(coach), coach.count],
                header: coachRow(coach.name),
                ...(winner?.trainer === true ? uitblinkerLine : {}),
                total: true,
              },
            ]),
      ]}
      sortable={false}
    />
  )
}

/**
 * The ratings in the card on the page of a match (issue 2891), short: the compact mark of the
 * Uitblinker, under it the next two with their average, and a button that adds the others to
 * that list (issue 2925). The head coach stands in the ranking among the players, after a
 * player with the same average and as many ratings. Without an Uitblinker a line says so, and
 * the button shows the whole list. A list with no row beyond those shown has no button.
 */
function ShortRatings({ names, ratings }: { names: ReadonlyMap<number, RecordedPlayerName>; ratings: MatchRatings }) {
  const { coach, players, winner } = ratings
  const others = orderRatings([
    ...players.map((player) => ({ ...player, trainer: false })),
    ...(coach === undefined ? [] : [{ ...coachCandidate(coach), name: coach.name, trainer: true as const }]),
  ]).filter((row) =>
    winner === undefined
      ? true
      : winner.trainer === true
        ? !row.trainer
        : row.trainer || row.playerId !== winner.playerId,
  )
  const shown =
    winner === undefined ? 0 : Math.min(runnersUpShown, others.filter((row) => row.count >= ratingMinimum).length)

  // A coach who is the Uitblinker stands above already, so he doesn't come with the button.
  const trainerComes = coach !== undefined && winner?.trainer !== true

  return (
    <>
      {winner === undefined ? (
        <Text>Nog geen speler heeft genoeg cijfers voor een gemiddelde.</Text>
      ) : (
        <Winner
          appearance="compact"
          average={gradeText(winner.average)}
          label="Uitblinker van de wedstrijd"
          line={`Gemiddelde van ${formatNumber(winner.count)} cijfers`}
          name={winner.name}
        />
      )}
      {others.length === 0 ? null : (
        <ShowAll
          moreLabel={`Toon alle ${players.length} spelers${trainerComes ? ' en de trainer' : ''}`}
          shown={shown}
          total={others.length}
        >
          <DescriptionList aligned stacked>
            {others.map((row) => (
              <DescriptionList.Item
                key={row.trainer ? 'trainer' : row.playerId}
                term={
                  row.trainer ? (
                    // "(trainer)" is part of the name, so it has the weight and colour of it.
                    <PlayerName
                      givenName={coachRow(nameOfPlayer(row.name, undefined).givenName ?? row.name)}
                      surname=""
                    />
                  ) : (
                    <PlayerName {...shownName(row, names)} />
                  )
                }
              >
                {row.count >= ratingMinimum ? <ForScreenReaders>gemiddeld </ForScreenReaders> : null}
                {averageText(row)}
              </DescriptionList.Item>
            ))}
          </DescriptionList>
        </ShowAll>
      )}
    </>
  )
}

const getRatingWindow = cacheFor(60 * 1000, () => findRatingWindow(getDatabase().db))

const getRunningSupporters = cacheForKey(60 * 1000, async (key) =>
  supportersIn(await loadRunningRatings(getDatabase().db, Number(key))),
)

/**
 * The ratings of a new match for its card, or nothing: when the window has not closed and is
 * not open for this match, when the record has none, or when nobody rated yet.
 */
export async function loadNewMatchRatings(match: { id: number }): Promise<NewMatchRatings | undefined> {
  const ratings = await fansMatchRatings(match.id)

  if (ratings !== undefined) {
    return { ratings, state: 'closed' }
  }

  const window = await getRatingWindow()

  if (window.state !== 'open' || window.match.id !== match.id) {
    return undefined
  }

  const supporters = await getRunningSupporters(String(match.id))

  return supporters > 0 ? { closesAt: window.closesAt, state: 'open', supporters } : undefined
}

/** The ratings of a new match. A failed reading leaves the card out and logs it. */
export async function readNewMatchRatings(match: { id: number }) {
  try {
    return await loadNewMatchRatings(match)
  } catch (error) {
    console.error(`Could not read what supporters rated at match ${match.id}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The ratings of an old match. A failed reading leaves the card out and logs it. */
export async function readOldMatchRatings(match: { id: number }) {
  try {
    return await loadOldMatchRatings(match)
  } catch (error) {
    console.error(`Could not read what supporters rated at old match ${match.id}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The second line of the row of the Uitblinker: the mark, and the word that says it. */
const uitblinkerLine = { secondary: 'Uitblinker', secondaryMark: <Winner.Mark /> }

/**
 * The player of the line-up whom the card Útblinker shows as the Uitblinker, as the id of his
 * place in the record, or nothing: while the window is open, without enough ratings, when the
 * head coach is it, or when the record does not have him.
 */
export function uitblinkerAppearance(oldRatings: MatchRatings | undefined, newRatings: NewMatchRatings | undefined) {
  const ratings =
    oldRatings ??
    (newRatings?.state === 'closed' && newRatings.ratings.supporters >= ratingMinimum ? newRatings.ratings : undefined)
  const playerId = ratings?.winner?.playerId

  return playerId === undefined
    ? undefined
    : (ratings?.players.find((player) => player.playerId === playerId)?.appearanceId ?? undefined)
}

/** The average in the table, or why there is none. */
function averageText({ average, count }: { average: number; count: number }) {
  return count >= ratingMinimum ? gradeText(average) : 'nog te weinig cijfers'
}

function rowOf(
  player: RatedPlayer,
  winner: Uitblinker | undefined,
  names: ReadonlyMap<number, RecordedPlayerName> | undefined,
): DataTableRow {
  const name = shownName(player, names)

  return {
    cells: [averageText(player), player.count],
    display: <PlayerName {...name} />,
    // The name as it shows, so the table knows how wide its longest word is.
    header: [name.givenName, name.surname].filter(Boolean).join(' '),
    // In words and on a line of its own: a label in the cell is too wide for a narrow card.
    ...(winner?.playerId === player.playerId ? uitblinkerLine : {}),
  }
}

/** The name of a player as the record writes it, and else as it stands. */
function shownName(player: RatedPlayer, names: ReadonlyMap<number, RecordedPlayerName> | undefined) {
  const known = player.appearanceId === null ? undefined : names?.get(player.appearanceId)

  return nameOfPlayer(player.name, known)
}
