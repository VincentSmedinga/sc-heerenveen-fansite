import type { PublicMatch } from '@fansite/db/queries'

import {
  Card,
  DescriptionList,
  Heading,
  JoinedNames,
  PlayerName,
  tableColumns,
  Text,
  TopScorersTable,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CountPlace, countRows, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { type MultiGoalScorer } from './matches'
import { imageCredit } from './MatchViews'
import { type PlayerGoals } from './player-goals'

// The cards of the theme page Doelpunten of Spelers that a season and all seasons share with
// the other theme page in a different form: Hattricks of a season and Strafschoppen. Records
// and the Hattricks of all seasons are in AllTimePlayersCards.tsx.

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

/**
 * The card Strafschoppen of the theme page Doelpunten of Spelers: how many of our goals were a
 * penalty. With all seasons, the first five places of the players who scored the most of them
 * stand above that sentence (`top`). The card is soft, in the side column, and a line says for
 * how many matches we know the goals. Without a goal there is no card.
 */
export function PlayerPenaltiesCard({
  competition,
  competitions,
  goals,
  matches,
  seasonOnImage,
  top,
}: {
  competition: CompetitionChoice
  competitions: Iterable<string>
  goals: PlayerGoals
  matches: readonly Pick<PublicMatch, 'dataSource'>[]
  seasonOnImage?: string | undefined
  /** The players with the most penalties of all seasons, which a season doesn't have. */
  top?: readonly CountPlace[] | undefined
}) {
  if (goals.goals === 0) {
    return null
  }

  return (
    <Card aria-labelledby="strafschoppen" shareable={imageCredit(true, seasonOnImage, matches)} surface="soft">
      <Heading anchor id="strafschoppen" level={2}>
        Strafschoppen
      </Heading>
      {top !== undefined && top.length > 0 && (
        <TopScorersTable
          caption={`De top ${shortListPlaces} van de spelers die de meeste strafschoppen benutten voor sc Heerenveen, in ${competitionWords(competition, competitions)}`}
          figure={tableColumns.penalties}
          rows={countRows(top)}
        />
      )}
      <Text>{penaltiesSentence(goals.penalties, goals.goals)}</Text>
      <DataLine missing={[missingData(goals.known, goals.played, 'de doelpunten')]} />
    </Card>
  )
}

/**
 * The card Hattricks of a season: under "Hattricks" the players who scored one, and under
 * "Dubbelslagen" the players who scored twice in one match, each with `2×` when it was more
 * than once. A player with a hattrick is not in the doubles of that match (see
 * `specialGoalsOf`). Nobody has any: "Nog geen", or "Geen" for a season that is over
 * (`seasonOnImage`). The card is soft, in the side column, and a line says for how many
 * matches we know the goals.
 */
export function SeasonHattricksCard({
  coverage,
  doubles,
  hattricks,
  matches,
  seasonOnImage,
}: {
  /** The played matches of the card, and of them the ones whose goals we know. */
  coverage: { known: number; played: number }
  doubles: MultiGoalScorer[]
  hattricks: MultiGoalScorer[]
  matches: readonly Pick<PublicMatch, 'dataSource'>[]
  seasonOnImage?: string | undefined
}) {
  const nobody = seasonOnImage === undefined ? 'Nog geen' : 'Geen'

  return (
    <Card aria-labelledby="hattricks" shareable={imageCredit(true, seasonOnImage, matches)} surface="soft">
      <Heading anchor id="hattricks" level={2}>
        Hattricks
      </Heading>
      <DescriptionList stacked>
        <DescriptionList.Item empty={hattricks.length === 0} term="Hattricks">
          <MultiGoalValue nobody={nobody} players={hattricks} />
        </DescriptionList.Item>
        <DescriptionList.Item empty={doubles.length === 0} term="Dubbelslagen">
          <MultiGoalValue nobody={nobody} players={doubles} />
        </DescriptionList.Item>
      </DescriptionList>
      <DataLine missing={[missingData(coverage.known, coverage.played, 'de doelpunten')]} />
    </Card>
  )
}
