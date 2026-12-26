import type { PublicMatch } from '@fansite/db/queries'

import {
  Card,
  DescriptionList,
  Heading,
  JoinedNames,
  PlayerName,
  type TableColumn,
  tableColumns,
  Text,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CountPlace, countRows, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { type MultiGoalScorer } from './matches'
import { imageCredit } from './MatchViews'
import { type PlayerGoals } from './player-goals'
import { allHattricksPath, allPenaltyScorersPath } from './season-page'
import { amountOf, restSentence, type TopCut } from './top-places'

// The card Hattricks en strafschoppen of the theme page Doelpunten of Spelers, of a season and
// of all seasons. Records is in AllTimePlayersCards.tsx.

/**
 * The players of the hattricks or the doubles on one line, each with his name as one name (see
 * `PlayerName`), separated by commas, and for a player who did it more than once how often
 * (`2×`). Nobody has any: the words of `nobody` (the pair marks it as empty, so it is quiet).
 */
export function MultiGoalValue({ nobody, players }: { nobody: string; players: MultiGoalScorer[] }) {
  if (players.length === 0) {
    return <Text>{nobody}</Text>
  }

  return (
    <Text>
      <JoinedNames
        names={players.map(({ givenName, href, id, surname, times }) => ({
          key: id,
          name: (
            <>
              <PlayerName givenName={givenName} href={href} surname={surname} />
              {times > 1 && ` ${times}×`}
            </>
          ),
        }))}
      />
    </Text>
  )
}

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

  return `${formatNumber(penalties)} van de ${formatNumber(goals)} doelpunten was een strafschop (${
    penalties > 0 && share === 0 ? 'minder dan 1' : share
  }%)`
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
 * "Hattricks" how many there are, the top five of the players with the most of them,
 * and always a link to the page that has every hattrick with its match, because the matches are
 * only there; without a hattrick the part is left out. Under "Strafschoppen" the top five of
 * the players who scored the most penalties, and the sentence with the share. A line
 * says for how many matches we know the goals. With more than five players who scored one the
 * card ends with a link to the page that has them all. Without a goal there is no card.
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
          <ListLink competition={competition} path={allHattricksPath}>
            {total === 1 ? 'De hattrick' : `Alle ${formatNumber(total)} hattricks`}
          </ListLink>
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
      {penaltyScorersTotal > shortListPlaces ? (
        <ListLink competition={competition} path={allPenaltyScorersPath}>
          {`Alle ${formatNumber(penaltyScorersTotal)} spelers met een benutte strafschop`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The card Hattricks en strafschoppen of a season, soft, in the side column: under "Hattricks"
 * the players who scored one, under "Dubbelslagen" the players who scored twice in one match,
 * each with `2×` when it was more than once, and under "Strafschoppen" how many of our goals
 * were a penalty. A player with a hattrick is not in the doubles of that match (see
 * `specialGoalsOf`). Nobody has any: "Nog geen", or "Geen" for a season that is over
 * (`seasonOnImage`). A line says for how many matches we know the goals. Without a goal there
 * is no card.
 */
export function SeasonHattricksAndPenaltiesCard({
  doubles,
  goals,
  hattricks,
  matches,
  seasonOnImage,
}: {
  doubles: MultiGoalScorer[]
  goals: PlayerGoals
  hattricks: MultiGoalScorer[]
  matches: readonly Pick<PublicMatch, 'dataSource'>[]
  seasonOnImage?: string | undefined
}) {
  if (goals.goals === 0) {
    return null
  }

  const nobody = seasonOnImage === undefined ? 'Nog geen' : 'Geen'

  return (
    <Card
      aria-labelledby={hattricksAndPenaltiesCard.id}
      shareable={imageCredit(true, seasonOnImage, matches)}
      surface="soft"
    >
      <Heading anchor id={hattricksAndPenaltiesCard.id} level={2}>
        {hattricksAndPenaltiesCard.name}
      </Heading>
      <DescriptionList stacked>
        <DescriptionList.Item empty={hattricks.length === 0} term="Hattricks">
          <MultiGoalValue nobody={nobody} players={hattricks} />
        </DescriptionList.Item>
        <DescriptionList.Item empty={doubles.length === 0} term="Dubbelslagen">
          <MultiGoalValue nobody={nobody} players={doubles} />
        </DescriptionList.Item>
        <DescriptionList.Item term="Strafschoppen">
          <Text>{penaltiesSentence(goals.penalties, goals.goals)}</Text>
        </DescriptionList.Item>
      </DescriptionList>
      <DataLine missing={[missingData(goals.known, goals.played, 'de doelpunten')]} />
    </Card>
  )
}
