import type { PublicMatch } from '@fansite/db/queries'

import {
  Card,
  FigureList,
  Heading,
  PlayerName,
  ShortMatch,
  ShowAll,
  type TableColumn,
  tableColumns,
  Text,
  TopScorersTable,
  type TopScorersTableMatch,
  type TopScorersTableRow,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CountPlace, countRows, matchKey, type MultipleGoals, shortListPlaces } from './all-time-players'
import { type CompetitionChoice, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { ListLink } from './ListPage'
import { formatShortDay } from './match-format'
import { shootOutOf } from './match-result'
import { MatchThenDay } from './MatchThenDay'
import { imageCredit } from './MatchViews'
import { type PlayerGoals } from './player-goals'
import { allMultipleGoalsPath, allPenaltyScorersPath } from './season-page'
import { amountOf, cutTopPlaces, restSentence } from './top-places'

// The cards Meerdere doelpunten and Strafschopnemers of the theme page Doelpunten of Spelers,
// of a season and of all seasons. Records van spelers is in AllTimePlayersCards.tsx.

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

/** The heading and anchor of the card with the times a player scored more than once. */
export const multipleGoalsCard = { id: 'meerdere-doelpunten', name: 'Meerdere doelpunten' } as const

/** The heading and anchor of the card with the players who scored our penalties. */
export const penaltyTakersCard = { id: 'strafschopnemers', name: 'Strafschopnemers' } as const

/**
 * The card Meerdere doelpunten, soft, in the side column: every time a player scored twice or
 * more in one match, the most goals first and then the newest first, cut as every top five
 * (see `cutTopPlaces`), with a sentence for the group that doesn't fit. A season has every
 * line behind its button. All seasons ends with the link to the list page. Without such a time
 * in the choice there is no card.
 */
export function MultipleGoalsCard({
  allSeasons = false,
  competition,
  coverage,
  list,
  matches,
  reportHrefs,
  season,
  seasonOnImage,
}: {
  allSeasons?: boolean
  competition: CompetitionChoice
  /** For how many of the played matches we know the goals. */
  coverage: Pick<PlayerGoals, 'known' | 'played'>
  /** Every time, in order (see `multipleGoalsOf`). */
  list: readonly MultipleGoals[]
  matches: readonly Pick<PublicMatch, 'dataSource'>[]
  reportHrefs: ReadonlyMap<string, string>
  season?: string | undefined
  seasonOnImage?: string | undefined
}) {
  if (list.length === 0) {
    return null
  }

  const { left, shown } = cutTopPlaces(list, (item) => list.findIndex((other) => other.goals === item.goals) + 1)
  const rest = moreGoalsSentence(left, shown.length > 0)
  const lines = (items: readonly MultipleGoals[]) => (
    <FigureList aria-label={`${multipleGoalsCard.name}, de meeste eerst`}>
      {items.map((item) => multipleGoalsLine(item, reportHrefs))}
    </FigureList>
  )
  const times = `${formatNumber(list.length)} keer meerdere doelpunten`
  const missing = <DataLine missing={[missingData(coverage.known, coverage.played, 'de doelpuntenmakers')]} />

  return (
    <Card aria-labelledby={multipleGoalsCard.id} shareable={imageCredit(true, seasonOnImage, matches)} surface="soft">
      <Heading anchor id={multipleGoalsCard.id} level={2}>
        {multipleGoalsCard.name}
      </Heading>
      {allSeasons ? (
        <>
          {shown.length === 0 ? null : lines(shown)}
          {rest === undefined ? null : <Text>{rest}</Text>}
          {missing}
          <ListLink competition={competition} path={allMultipleGoalsPath}>
            {list.length === 1 ? 'De keer met meerdere doelpunten' : `Alle ${times}`}
          </ListLink>
        </>
      ) : (
        <>
          <ShowAll
            closedNote={rest}
            lessLabel="Toon minder wedstrijden met meerdere doelpunten"
            moreLabel={`Toon alle ${times}${season === undefined ? '' : ` in ${season}`}`}
            shown={shown.length}
            total={list.length}
          >
            {lines(list)}
          </ShowAll>
          {missing}
        </>
      )}
    </Card>
  )
}

/**
 * The card Strafschopnemers, soft, in the side column: the players who scored our penalties,
 * the sentence with the share and a line that says for how many matches we know the goals. All
 * seasons shows the top five, and with more players than that a link to the list page. A season
 * has every player behind its button, each with a row of their own that opens to the matches in
 * which the player scored from a penalty (#2722). Without a goal there is no card.
 */
export function PenaltyTakersCard({
  allSeasons = false,
  competition,
  competitions,
  goals,
  matches,
  places,
  rowMatches,
  season,
  seasonOnImage,
}: {
  allSeasons?: boolean
  competition: CompetitionChoice
  competitions: Iterable<string>
  goals: PlayerGoals
  matches: readonly Pick<PublicMatch, 'dataSource'>[]
  /** Every player with a penalty, in places (see `penaltiesOf`). */
  places: readonly CountPlace[]
  /** The matches with a penalty of each player of a season, by the id of the place. */
  rowMatches?: ReadonlyMap<string, TopScorersTableMatch[]> | undefined
  season?: string | undefined
  seasonOnImage?: string | undefined
}) {
  if (goals.goals === 0) {
    return null
  }

  const words = competitionWords(competition, competitions)
  const { left, shown } = cutTopPlaces(places, (place) => place.position)

  return (
    <Card aria-labelledby={penaltyTakersCard.id} shareable={imageCredit(true, seasonOnImage, matches)} surface="soft">
      <Heading anchor id={penaltyTakersCard.id} level={2}>
        {penaltyTakersCard.name}
      </Heading>
      {places.length === 0 ? null : allSeasons ? (
        <>
          {shown.length === 0 ? null : (
            <TopScorersTable
              caption={`De top ${shortListPlaces} van de spelers die de meeste strafschoppen benutten voor sc Heerenveen, in ${words}`}
              figure={tableColumns.penalties}
              rows={countRows(shown)}
            />
          )}
          {left[0] === undefined ? null : (
            <Text>
              {restSentence({
                after: shown.length > 0,
                amount: amountOf(left[0].times, 'strafschop', 'strafschoppen'),
                count: left.length,
              })}
            </Text>
          )}
        </>
      ) : (
        <SeasonCountList
          caption={`De spelers die een strafschop benutten voor sc Heerenveen in het seizoen ${season}, in ${words}`}
          figure={tableColumns.penalties}
          many="strafschoppen"
          one="strafschop"
          places={places}
          rowMatches={rowMatches}
          who="met een benutte strafschop"
        />
      )}
      <Text>{penaltiesSentence(goals.penalties, goals.goals)}</Text>
      <DataLine missing={[missingData(goals.known, goals.played, 'de doelpuntenmakers')]} />
      {allSeasons && places.length > shortListPlaces ? (
        <ListLink competition={competition} path={allPenaltyScorersPath}>
          {`Alle ${formatNumber(places.length)} spelers met een benutte strafschop`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The sentence for the group a top five leaves out: `Nog 12 keer 3 doelpunten`, without "Nog"
 * when no line stands above it.
 */
function moreGoalsSentence(left: readonly MultipleGoals[], after: boolean) {
  const [first] = left

  return first === undefined
    ? undefined
    : `${after ? 'Nog ' : ''}${formatNumber(left.length)} keer ${first.goals} doelpunten`
}

/** A line of the card: the number of goals, the player and the match in which. */
function multipleGoalsLine({ goals, id, match, scorer }: MultipleGoals, reportHrefs: ReadonlyMap<string, string>) {
  return (
    <FigureList.Item
      detail={
        <MatchThenDay date={match.date} day={formatShortDay(match.date)}>
          <ShortMatch
            extraTime={match.extraTime}
            goalsAgainst={match.goalsAgainst}
            goalsFor={match.goalsFor}
            home={match.home}
            href={reportHrefs.get(matchKey(match.season, match.competition, match.round))}
            neutral={match.neutral}
            opponent={match.opponent}
            stadium={match.stadium}
            {...shootOutOf(match)}
          />
        </MatchThenDay>
      }
      figure={
        <>
          {goals}
          <Text as="span" className="hf-visually-hidden">
            {' doelpunten'}
          </Text>
        </>
      }
      key={`${id}-${match.date}`}
    >
      <PlayerName givenName={scorer.givenName} href={scorer.href} surname={scorer.surname} />
    </FigureList.Item>
  )
}

/**
 * The ranking of a season: every player has a row of their own in the table, which opens to
 * the matches, and the button shows the places under the top five (see `cutTopPlaces`). A group
 * too large for the top five is a sentence until then, as in every top five (#2611).
 */
function SeasonCountList({
  caption,
  figure,
  many,
  one,
  places,
  rowMatches,
  who,
}: {
  caption: string
  figure: TableColumn
  many: string
  one: string
  places: readonly CountPlace[]
  rowMatches?: ReadonlyMap<string, TopScorersTableMatch[]> | undefined
  /** What the players of the list did, for the name of the button: `met een hattrick`. */
  who: string
}) {
  const { left, shown } = cutTopPlaces(places, (place) => place.position)
  // One row for each player: only such a row opens to the player's matches.
  const rows: TopScorersTableRow[] = places.map(({ id, position, scorer, times }) => {
    const matches = rowMatches?.get(id)

    return {
      goals: times,
      players: [
        {
          ...scorer,
          id,
          ...(matches === undefined
            ? {}
            : {
                matches,
                matchesCaption: `De wedstrijden waarin ${scorer.player} een ${one} benutte`,
                matchesNoun: many,
              }),
        },
      ],
      position,
    }
  })

  return (
    <ShowAll
      closedNote={
        left[0] === undefined
          ? undefined
          : restSentence({ after: shown.length > 0, amount: amountOf(left[0].times, one, many), count: left.length })
      }
      lessLabel={`Toon minder spelers ${who}`}
      moreLabel={`Toon alle ${formatNumber(places.length)} spelers ${who}`}
      shown={shown.length}
      total={rows.length}
    >
      <TopScorersTable caption={caption} figure={figure} rows={rows} shownRows={shown.length} />
    </ShowAll>
  )
}
