import type { PublicMatch } from '@fansite/db/queries'

import { Card, Heading, ShowAll, type TableColumn, tableColumns, Text, TopScorersTable } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CountPlace, countRows, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { type MultiGoalScorer } from './matches'
import { imageCredit } from './MatchViews'
import { type PlayerGoals } from './player-goals'
import { allHattricksPath, allPenaltyScorersPath } from './season-page'
import { amountOf, cutTopPlaces, restSentence, type TopCut } from './top-places'

// The card Hattricks en strafschoppen of the theme page Doelpunten of Spelers, of a season and
// of all seasons. Records is in AllTimePlayersCards.tsx.

/**
 * How many of our goals were penalties, as a sentence: "3 van de 65 doelpunten was een
 * strafschop (5%)". A zero stays a number. One goal is in words, because "1 van de 1" reads
 * oddly. A share that rounds to nothing says so ("minder dan 1%"), so a penalty never looks
 * like none.
 */
export function penaltiesSentence(penalties: number, goals: number) {
  if (goals === 1) {
    return penalties === 1 ? 'Ons enige doelpunt was een strafschop' : 'Ons enige doelpunt was geen strafschop'
  }

  const share = Math.round((penalties / goals) * 100)

  return `${formatNumber(penalties)} van de ${formatNumber(goals)} doelpunten ${
    penalties === 1 ? 'was een strafschop' : 'waren strafschoppen'
  } (${penalties > 0 && share === 0 ? 'minder dan 1' : share}%)`
}

/** A top five of a count per player: its table, and the sentence for a group left out. */
function TopCountList({
  caption,
  cut: { left, shown },
  figure,
  many,
  one,
}: {
  caption: string
  cut: TopCut<CountPlace>
  figure: TableColumn
  many: string
  one: string
}) {
  return (
    <>
      {shown.length === 0 ? null : <TopScorersTable caption={caption} figure={figure} rows={countRows(shown)} />}
      {left[0] === undefined ? null : (
        <Text>
          {restSentence({ after: shown.length > 0, amount: amountOf(left[0].times, one, many), count: left.length })}
        </Text>
      )}
    </>
  )
}

/** The heading and anchor of the card with the hattricks and the penalties (#2485). */
export const hattricksAndPenaltiesCard = {
  id: 'hattricks-en-strafschoppen',
  name: 'Hattricks en strafschoppen',
} as const

/**
 * The card Hattricks en strafschoppen of all seasons, soft, in the side column. Under
 * "Hattricks" how many there are and the top five of the players with the most of them;
 * without a hattrick the part is left out. Under "Strafschoppen" the top five of
 * the players who scored the most penalties, and the sentence with the share. A line
 * says for how many matches we know the goals. The card ends with its links: always one to the
 * page that has every hattrick with its match, because the matches are only there, and with
 * more than five players who scored a penalty one to the page that has them all. Without a
 * goal there is no card.
 */
export function AllTimeHattricksAndPenaltiesCard({
  competition,
  competitions,
  goals,
  hattricks,
  matches,
  penaltyScorers,
  penaltyScorersTotal,
}: {
  competition: CompetitionChoice
  competitions: Iterable<string>
  goals: PlayerGoals
  hattricks: { top: TopCut<CountPlace>; total: number }
  matches: readonly Pick<PublicMatch, 'dataSource'>[]
  /** The top five of the players with the most penalties. */
  penaltyScorers: TopCut<CountPlace>
  /** How many players scored a penalty. */
  penaltyScorersTotal: number
}) {
  if (goals.goals === 0) {
    return null
  }

  const { top, total } = hattricks
  const words = competitionWords(competition, competitions)

  return (
    <Card
      aria-labelledby={hattricksAndPenaltiesCard.id}
      shareable={imageCredit(true, undefined, matches)}
      surface="soft"
    >
      <Heading anchor id={hattricksAndPenaltiesCard.id} level={2}>
        {hattricksAndPenaltiesCard.name}
      </Heading>
      {total > 0 && (
        <>
          <Heading level={3}>Hattricks</Heading>
          <Text>{total === 1 ? '1 hattrick' : `${formatNumber(total)} hattricks`}</Text>
          <TopCountList
            caption={`De top ${shortListPlaces} van de spelers met de meeste hattricks voor sc Heerenveen, in ${words}`}
            cut={top}
            figure={tableColumns.hattricks}
            many="hattricks"
            one="hattrick"
          />
        </>
      )}
      <Heading level={3}>Strafschoppen</Heading>
      <TopCountList
        caption={`De top ${shortListPlaces} van de spelers die de meeste strafschoppen benutten voor sc Heerenveen, in ${words}`}
        cut={penaltyScorers}
        figure={tableColumns.penalties}
        many="strafschoppen"
        one="strafschop"
      />
      <Text>{penaltiesSentence(goals.penalties, goals.goals)}</Text>
      <DataLine missing={[missingData(goals.known, goals.played, 'de doelpunten')]} />
      {total > 0 && (
        <ListLink competition={competition} path={allHattricksPath}>
          {total === 1 ? 'De hattrick' : `Alle ${formatNumber(total)} hattricks`}
        </ListLink>
      )}
      {penaltyScorersTotal > shortListPlaces ? (
        <ListLink competition={competition} path={allPenaltyScorersPath}>
          {`Alle ${formatNumber(penaltyScorersTotal)} spelers met een benutte strafschop`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/** The places of players who are in the order of their counts; equal counts share a place. */
const placesOf = (players: readonly MultiGoalScorer[]): CountPlace[] => {
  const places: CountPlace[] = []

  for (const { id, times, ...scorer } of players) {
    const last = places.at(-1)

    places.push({ id, position: last?.times === times ? last.position : places.length + 1, scorer, times })
  }

  return places
}

/**
 * The ranking of a season: every player is in the table, and the button shows the places under
 * the top five (see `cutTopPlaces`). A group too large for the top five is a sentence until
 * then, as in every top five (#2611).
 */
function SeasonCountList({
  caption,
  figure,
  many,
  one,
  places,
  who,
}: {
  caption: string
  figure: TableColumn
  many: string
  one: string
  places: readonly CountPlace[]
  /** What the players of the list did, for the name of the button: `met een hattrick`. */
  who: string
}) {
  const { left, shown } = cutTopPlaces(places, (place) => place.position)
  const rows = countRows(places)

  return (
    <ShowAll
      closedNote={
        left[0] === undefined
          ? undefined
          : restSentence({ after: shown.length > 0, amount: amountOf(left[0].times, one, many), count: left.length })
      }
      lessLabel={`Toon minder spelers ${who}`}
      moreLabel={`Toon alle ${formatNumber(places.length)} spelers ${who}`}
      shown={countRows(shown).length}
      total={rows.length}
    >
      <TopScorersTable caption={caption} figure={figure} rows={rows} shownRows={countRows(shown).length} />
    </ShowAll>
  )
}

/** How many there are of something, such as `1 hattrick` or `3 hattricks`. */
const totalOf = (players: readonly MultiGoalScorer[], one: string, many: string) => {
  const total = players.reduce((sum, player) => sum + player.times, 0)

  return `${formatNumber(total)} ${total === 1 ? one : many}`
}

/**
 * The card Hattricks en strafschoppen of a season, soft, in the side column, with the parts of
 * all seasons and the doubles. Under "Hattricks" and "Dubbelslagen" how many there are and the
 * ranking of the players; a part without any is left out. A player with a hattrick is not in
 * the doubles of that match (see `specialGoalsOf`). Under "Strafschoppen" the ranking of the
 * players who scored one and the sentence with the share. A line says for how many matches we
 * know the goals. Without a goal there is no card.
 */
export function SeasonHattricksAndPenaltiesCard({
  competition,
  competitions,
  doubles,
  goals,
  hattricks,
  matches,
  penaltyScorers,
  season,
  seasonOnImage,
}: {
  competition: CompetitionChoice
  competitions: Iterable<string>
  doubles: MultiGoalScorer[]
  goals: PlayerGoals
  hattricks: MultiGoalScorer[]
  matches: readonly Pick<PublicMatch, 'dataSource'>[]
  /** Every player with a penalty, in places (see `penaltiesOf`). */
  penaltyScorers: readonly CountPlace[]
  season: string
  seasonOnImage?: string | undefined
}) {
  if (goals.goals === 0) {
    return null
  }

  const where = `voor sc Heerenveen in het seizoen ${season}, in ${competitionWords(competition, competitions)}`

  return (
    <Card
      aria-labelledby={hattricksAndPenaltiesCard.id}
      shareable={imageCredit(true, seasonOnImage, matches)}
      surface="soft"
    >
      <Heading anchor id={hattricksAndPenaltiesCard.id} level={2}>
        {hattricksAndPenaltiesCard.name}
      </Heading>
      {hattricks.length > 0 && (
        <>
          <Heading level={3}>Hattricks</Heading>
          <Text>{totalOf(hattricks, 'hattrick', 'hattricks')}</Text>
          <SeasonCountList
            caption={`De spelers met een hattrick ${where}`}
            figure={tableColumns.hattricks}
            many="hattricks"
            one="hattrick"
            places={placesOf(hattricks)}
            who="met een hattrick"
          />
        </>
      )}
      {doubles.length > 0 && (
        <>
          <Heading level={3}>Dubbelslagen</Heading>
          <Text>{totalOf(doubles, 'dubbelslag', 'dubbelslagen')}</Text>
          <SeasonCountList
            caption={`De spelers met een dubbelslag ${where}`}
            figure={tableColumns.doubles}
            many="dubbelslagen"
            one="dubbelslag"
            places={placesOf(doubles)}
            who="met een dubbelslag"
          />
        </>
      )}
      <Heading level={3}>Strafschoppen</Heading>
      {penaltyScorers.length > 0 && (
        <SeasonCountList
          caption={`De spelers die een strafschop benutten ${where}`}
          figure={tableColumns.penalties}
          many="strafschoppen"
          one="strafschop"
          places={penaltyScorers}
          who="met een benutte strafschop"
        />
      )}
      <Text>{penaltiesSentence(goals.penalties, goals.goals)}</Text>
      <DataLine missing={[missingData(goals.known, goals.played, 'de doelpunten')]} />
    </Card>
  )
}
