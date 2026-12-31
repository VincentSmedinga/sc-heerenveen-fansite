import { seasonOf } from '@fansite/db/season'
import {
  Card,
  CardLink,
  DataTable,
  Heading,
  PlayerFiguresTable,
  PlayerName,
  type TableColumn,
  tableColumns,
  tableLegend,
  Text,
  TopScorersTable,
  type TopScorersTableRow,
} from '@fansite/design-system'

import type { WithoutMatches } from './players-without-matches'
import type { RecordFigures } from './record-figures'

import { allPlayersCardId, type AllPlayersCardLink, allPlayersCardLinks } from './all-players-table'
import { type CompetitionChoice, competitionQuery, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { PlayersWithoutMatches } from './PlayersWithoutMatches'
import {
  assistCountsOf,
  assistsKnownEnough,
  cardsPartly,
  figureRows,
  goalkeeperRows,
  goalsOf,
  listedPlayers,
  maxMinutesSentence,
  partlyKnownAssists,
  playingTimeShare,
  type RankedFigure,
  rankedPlaces,
  substituteGoalsSentence,
  twoYellowsSentence,
  unknownCardsNote,
  unknownMinutesNote,
  withPlayingTimeShares,
  withRowMatches,
} from './record-figures'
import { assistMatchesOf, type ScorerMatch, substituteMatchesOf } from './scorer-matches'
import { allPlayersAddress } from './season-page'
import { amountOf, restSentence, topFivePlaces } from './top-places'

// The cards of the page Spelers with the figures of the match records (#832): the lists of the
// assists, the minutes, the substitutes who scored, the whole matches, the times a player went
// off and the times he came on (#1881), the cards (#1893), the goalkeepers (#1894), and the
// table of all the players. They count only the records with our eleven, say of how many
// played matches they miss that record, and name no source: they are our own data. Only a
// season that is over has its name on the image (`seasonOnImage`), and a card of it without
// anything to show names it and doesn't say "nog".

/** The words and columns of a card with a top five. */
type Ranking = {
  /** What each player of a row has, for the sentence about a group the list leaves out. */
  amount: (row: TopScorersTableRow, figures: RecordFigures) => string
  anchor: string
  caption: string
  column: TableColumn
  empty: string
  emptyOver: (season: string) => string
  heading: string
  line: (total: number, figures: RecordFigures) => string
  /** The line counts something else than the list, so it stands above the sentence too. */
  lineAlways?: true
  /** A sentence under the table that says how the list counts, when it needs one. */
  note?: (figures: RecordFigures) => string
  /** The second column of figures, beside `column`. */
  second?: TableColumn
  /** The places show their minutes as a share of the most a player could have played. */
  shares?: true
  /** The third column of figures, after `second`: the one the places follow. */
  third?: TableColumn
  topLine: (total: number, figures: RecordFigures) => string
  unknown: string
}

/**
 * The link at the foot of a card to the page with all the players (#2310), sorted on the column
 * of the card, with the season and the chosen competition kept. It is no part of the image of
 * the share button. `figure` is the card, so the link goes where the card goes.
 */
export function AllPlayersLink({
  competition,
  figure,
  season,
}: {
  competition: CompetitionChoice
  figure: AllPlayersCardLink
  season: string
}) {
  return (
    <CardLink data-hf-card-share-skip="" href={sortedPlayersAddress(season, competition, figure)}>
      {allPlayersCardLinks[figure].text}
    </CardLink>
  )
}

/** The address of the table of all players, sorted on the column of the card `figure`. */
export function sortedPlayersAddress(season: string, competition: CompetitionChoice, figure: AllPlayersCardLink) {
  const query = competitionQuery(competition)
  const { slug } = allPlayersCardLinks[figure]

  return `${allPlayersAddress(season, seasonOf(new Date()))}${query === '' ? '?' : `${query}&`}sorteer=${slug}`
}

/** What the figures rest on: the line under the content of a card. */
function Footing({
  figures,
  note,
  what,
}: {
  figures: Pick<RecordFigures, 'known' | 'played'>
  /** What the card says about its figures, before what we don't know. */
  note?: string | undefined
  what: string
}) {
  return <DataLine missing={[note, missingData(figures.known, figures.played, what)]} />
}

/** What the dash on the card Betrokken bij doelpunten means (#2847). */
const unknownAssistsSentence =
  'Een streepje: van deze speler hebben we geen opstelling, dus de assists en het totaal kennen we niet. De plaats volgt de doelpunten.'

const rankings = {
  assists: {
    amount: (row: TopScorersTableRow) => amountOf(row.goals, 'assist', 'assists'),
    anchor: allPlayersCardLinks.assists.anchor,
    caption: 'assists van sc Heerenveen',
    column: tableColumns.assists,
    empty: 'Er is nog geen assist in de wedstrijdgegevens.',
    emptyOver: (season: string) => `In de wedstrijdgegevens van ${season} staat geen assist.`,
    heading: 'Assists',
    line: (total: number) => (total === 1 ? '1 speler gaf een assist' : `${total} spelers gaven een assist`),
    topLine: (total: number) => `De top ${topFivePlaces} van ${total} spelers die een assist gaven`,
    unknown: 'de assists',
  },
  cards: {
    amount: (row: TopScorersTableRow) => amountOf(row.goals + (row.second ?? 0), 'kaart', 'kaarten'),
    anchor: allPlayersCardLinks.cards.anchor,
    caption: 'spelers met de meeste kaarten bij sc Heerenveen',
    column: tableColumns.yellow,
    empty: 'Nog geen kaarten.',
    emptyOver: (season: string) => `In ${season} kreeg niemand een kaart.`,
    heading: 'Kaarten',
    line: (total: number) => (total === 1 ? '1 speler kreeg een kaart' : `${total} spelers kregen een kaart`),
    // The list is on the yellow and the red together, as the table of all the players counts
    // them: the sentence under it says how two yellow cards in one match count.
    note: () => twoYellowsSentence,
    second: tableColumns.red,
    topLine: (total: number) => `De top ${topFivePlaces} van ${total} spelers die een kaart kregen`,
    unknown: 'de kaarten',
  },
  goalInvolvement: {
    amount: ({ goals, second = 0 }: TopScorersTableRow) =>
      [goals > 0 && amountOf(goals, 'doelpunt', 'doelpunten'), second > 0 && amountOf(second, 'assist', 'assists')]
        .filter(Boolean)
        .join(' en '),
    anchor: allPlayersCardLinks.goalInvolvement.anchor,
    caption: 'spelers die bij de meeste doelpunten betrokken waren bij sc Heerenveen',
    column: tableColumns.goals,
    empty: 'Er is nog geen doelpunt of assist in de wedstrijdgegevens.',
    emptyOver: (season: string) => `In de wedstrijdgegevens van ${season} staat geen doelpunt of assist.`,
    heading: 'Betrokken bij doelpunten',
    line: (total: number) =>
      total === 1 ? '1 speler was bij een doelpunt betrokken' : `${total} spelers waren bij een doelpunt betrokken`,
    note: () =>
      'Een doelpunt telt voor wie scoorde en een assist voor wie hem gaf, ieder één keer. Een strafschop telt als doelpunt, een eigen doelpunt niet. Een strafschop, een eigen doelpunt en een doelpunt zonder assist tellen niet mee bij de vraag of we de assists van een seizoen genoeg kennen.',
    second: tableColumns.assists,
    third: tableColumns.goalInvolvement,
    topLine: (total: number) => `De top ${topFivePlaces} van ${total} spelers die bij een doelpunt betrokken waren`,
    unknown: 'de doelpunten en assists',
  },
  minutes: {
    amount: (row: TopScorersTableRow, figures: RecordFigures) =>
      `${playingTimeShare(row.goals, figures.maxMinutes)} van de speeltijd`,
    anchor: allPlayersCardLinks.minutes.anchor,
    caption: 'spelers met de meeste speeltijd bij sc Heerenveen',
    column: tableColumns.playingTimeShare,
    empty: 'Er zijn nog geen minuten in de wedstrijdgegevens.',
    emptyOver: (season: string) => `In de wedstrijdgegevens van ${season} staan geen minuten.`,
    heading: 'Minuten',
    line: (total: number) => (total === 1 ? '1 speler heeft gespeeld' : `${total} spelers hebben gespeeld`),
    note: maxMinutesSentence,
    shares: true,
    topLine: (total: number) => `De top ${topFivePlaces} van ${total} spelers die speelden`,
    unknown: 'de minuten',
  },
  substituted: {
    amount: (row: TopScorersTableRow) => amountOf(row.goals, 'invalbeurt', 'invalbeurten'),
    anchor: allPlayersCardLinks.substituted.anchor,
    caption: 'spelers die het vaakst invielen voor sc Heerenveen',
    column: tableColumns.substituted,
    empty: 'Nog niemand viel in.',
    emptyOver: (season: string) => `In ${season} viel niemand in.`,
    heading: 'Finishers',
    line: (total: number) => (total === 1 ? '1 speler viel in' : `${total} spelers vielen in`),
    topLine: (total: number) => `De top ${topFivePlaces} van ${total} spelers die invielen`,
    unknown: 'de invallers',
  },
  substitutedOff: {
    amount: (row: TopScorersTableRow) => amountOf(row.goals, 'wissel', 'wissels'),
    anchor: allPlayersCardLinks.substitutedOff.anchor,
    caption: 'spelers die het vaakst werden gewisseld bij sc Heerenveen',
    column: tableColumns.substitutedOff,
    empty: 'Nog niemand werd gewisseld.',
    emptyOver: (season: string) => `In ${season} werd niemand gewisseld.`,
    heading: 'Starters',
    line: (total: number) => (total === 1 ? '1 speler werd gewisseld' : `${total} spelers werden gewisseld`),
    topLine: (total: number) => `De top ${topFivePlaces} van ${total} spelers die werden gewisseld`,
    unknown: 'de wissels',
  },
  substituteGoals: {
    amount: (row: TopScorersTableRow) => amountOf(row.goals, 'doelpunt', 'doelpunten'),
    anchor: allPlayersCardLinks.substituteGoals.anchor,
    caption: 'invallers die scoorden voor sc Heerenveen',
    column: tableColumns.substituteGoals,
    empty: 'Nog geen invaller scoorde.',
    emptyOver: (season: string) => `In ${season} scoorde geen invaller.`,
    heading: 'Invallers die scoorden',
    line: (_total: number, figures: RecordFigures) => substituteGoalsSentence(figures),
    // The goals and not the players, over all of them, also those outside the top five.
    lineAlways: true,
    topLine: (_total: number, figures: RecordFigures) => substituteGoalsSentence(figures),
    unknown: 'de invallers',
  },
  wholeMatches: {
    amount: (row: TopScorersTableRow) => amountOf(row.goals, 'volle wedstrijd', 'volle wedstrijden'),
    anchor: allPlayersCardLinks.wholeMatches.anchor,
    caption: 'spelers met de meeste volle wedstrijden bij sc Heerenveen',
    column: tableColumns.wholeMatches,
    empty: 'Nog niemand speelde een volle wedstrijd.',
    emptyOver: (season: string) => `In ${season} speelde niemand een volle wedstrijd.`,
    heading: 'Negentig minuten',
    line: (total: number) =>
      total === 1 ? '1 speler speelde een volle wedstrijd' : `${total} spelers speelden een volle wedstrijd`,
    topLine: (total: number) => `De top ${topFivePlaces} van ${total} spelers die een volle wedstrijd speelden`,
    unknown: 'de volle wedstrijden',
  },
} as const satisfies Record<RankedFigure, Ranking>

/**
 * The card with the table of all the players who played: the matches, the line-ups, the times
 * he came on, the minutes, the goals, the assists and the cards. Under the table stand the
 * players who did not play (`without`). It is a card of the main column, since the table is
 * wide, and white like the squad it follows.
 */
export function AllPlayersCard({
  competition,
  competitions,
  figures,
  partlyLineUps,
  season,
  seasonOnImage,
  whole,
  without,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches of the season, which name the league. */
  competitions: readonly string[]
  figures: RecordFigures
  /** The sentences of a choice with line-ups of only some matches (`partlyLineUpSentences`). */
  partlyLineUps?: readonly string[] | undefined
  season: string
  seasonOnImage?: string | undefined
  /** The figures of the whole season; without them a nought of assists is unknown. */
  whole?: RecordFigures | undefined
  /** The players who did not play (see `playersWithoutMatches`). */
  without?: undefined | WithoutMatches
}) {
  const players = listedPlayers(figures.players, figures.everyGoal)

  return (
    <Card aria-labelledby={allPlayersCardId} shareable={players.length > 0 ? { season: seasonOnImage } : undefined}>
      <Heading anchor id={allPlayersCardId} level={2}>
        Speeltijd per speler
      </Heading>
      {players.length === 0 ? (
        <Text>
          {seasonOnImage === undefined
            ? 'Er staan nog geen spelers in de wedstrijdgegevens.'
            : `In de wedstrijdgegevens van ${seasonOnImage} staan geen spelers.`}
        </Text>
      ) : (
        <>
          <DataTable.More about="kolommen van Speeltijd per speler">
            <PlayerFiguresTable
              caption={`Alle spelers die speelden voor sc Heerenveen in het seizoen ${season}, in ${competitionWords(competition, competitions)}`}
              rows={figureRows(
                figures.players,
                whole !== undefined && assistsKnownEnough(assistCountsOf(whole)),
                figures.everyGoal,
              )}
            />
          </DataTable.More>
        </>
      )}
      <PlayersWithoutMatches without={without} />
      {partlyLineUps === undefined ? (
        <DataLine
          missing={[
            players.length > 0 && twoYellowsSentence,
            unknownMinutesNote(figures.players),
            missingData(figures.known, figures.played, 'de spelers'),
            cardsPartly(figures) && unknownCardsNote,
          ]}
        />
      ) : (
        <DataLine
          missing={[players.length > 0 && twoYellowsSentence, unknownMinutesNote(figures.players), ...partlyLineUps]}
        />
      )}
      {players.length === 0 ? null : (
        <CardLink
          data-hf-card-share-skip=""
          href={`${allPlayersAddress(season, seasonOf(new Date()))}${competitionQuery(competition)}`}
        >
          Alle cijfers
        </CardLink>
      )}
    </Card>
  )
}

/**
 * The sentence in place of the list of assists of a season, or undefined when there is a list:
 * the season is known too little (`partlyKnownAssists`), or the choice has no assist. A season
 * without a list has no card Assists (#2707): its page says this sentence at the bottom.
 */
export function noAssistListSentence({
  competition,
  figures,
  seasonOnImage,
  whole,
}: {
  competition: CompetitionChoice
  figures: Pick<RecordFigures, 'players'>
  seasonOnImage?: string | undefined
  /** The figures of the whole season, which judge whether there is a list (#2609). */
  whole: Pick<RecordFigures, 'known' | 'played' | 'players'>
}): string | undefined {
  const partly = partlyKnownAssists(whole, { over: seasonOnImage, wholeOfChoice: competition !== 'all' })

  if (partly !== undefined || figures.players.some((player) => player.assists > 0)) {
    return partly
  }

  return seasonOnImage === undefined ? rankings.assists.empty : rankings.assists.emptyOver(seasonOnImage)
}

/**
 * A card with the top five of a figure (the assists, the minutes, the goals of substitutes, the
 * whole matches, the times off, the times on or the cards): a line under the heading for how
 * many players it is, the table with equal places shared, and under it what the figures rest
 * on. The cards have two columns, the yellow and the red, and a sentence under the table that
 * says how two yellow cards in one match count. Betrokken bij doelpunten (#2289) has three: the
 * goals, the assists and their total, which the places follow. The card is soft, unless
 * `surface` says otherwise, and has the button for an image. The card Invallers die scoorden
 * differs (#2098): its line counts goals. On it and on Assists (#2722) each player has a row of
 * their own, that opens to the matches in which the player scored after coming on, or gave an
 * assist. Assists without a list is no card (see `noAssistListSentence`).
 */
export function RankingCard({
  competition,
  competitions,
  figure,
  figures,
  rowMatches,
  season,
  seasonOnImage,
  surface = 'soft',
  whole = figures,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches of the season, which name the league. */
  competitions: readonly string[]
  figure: RankedFigure
  figures: RecordFigures
  /**
   * What the rows of Assists and Invallers die scoorden open to; the other cards have no use
   * for it, and without it no row opens.
   */
  rowMatches?: undefined | { matches: readonly ScorerMatch[]; recordHrefs: ReadonlyMap<string, string> }
  season: string
  seasonOnImage?: string | undefined
  /** The surface of the card: soft, unless the cards around it are soft and this one is not. */
  surface?: 'default' | 'soft'
  /**
   * The figures of the whole season, which judge whether Assists has a list (#2609); those of
   * the choice when it counts all competitions.
   */
  whole?: RecordFigures
}) {
  if (figure === 'assists' && noAssistListSentence({ competition, figures, seasonOnImage, whole }) !== undefined) {
    return null
  }

  const words: Ranking = rankings[figure]
  // Cards from the pages of the seasons: we may miss some, so no card is not "none" (#2730).
  const partly = figure === 'cards' && cardsPartly(figures)
  // Betrokken bij doelpunten counts the goals as the tables do (#2834).
  const counted =
    figure === 'goalInvolvement'
      ? figures.players.map((stats) => ({ ...stats, goals: goalsOf(stats, figures.everyGoal) }))
      : figures.players
  const ranked = rankedPlaces(counted, figure, true)
  const { total } = ranked
  const shown = words.shares ? withPlayingTimeShares(ranked.rows, figures.maxMinutes) : ranked.rows
  const rows = rowMatches === undefined ? shown : openingRows(shown, figure, figures, rowMatches)
  // The players of the list, those left to the sentence not counted.
  const named = rows.reduce((sum, row) => sum + row.players.length, 0)
  const rest =
    ranked.left[0] === undefined
      ? null
      : restSentence({
          after: named > 0,
          amount: words.amount(ranked.left[0], figures),
          count: ranked.left.reduce((sum, row) => sum + row.players.length, 0),
        })
  const note = total === 0 ? undefined : words.note?.(figures)
  const unknownMinutes = figure === 'minutes' ? unknownMinutesNote(figures.players) : undefined

  return (
    <Card
      aria-labelledby={words.anchor}
      shareable={total > 0 ? { season: seasonOnImage } : undefined}
      surface={surface}
    >
      <Heading anchor id={words.anchor} level={2}>
        {words.heading}
      </Heading>
      {total === 0 ? (
        <Text>
          {partly
            ? 'We kennen geen kaarten van onze spelers.'
            : seasonOnImage === undefined
              ? words.empty
              : words.emptyOver(seasonOnImage)}
        </Text>
      ) : (
        <>
          {named === 0 && !words.lineAlways ? null : (
            <Text>{named < total ? words.topLine(total, figures) : words.line(total, figures)}</Text>
          )}
          {named === 0 ? null : (
            <TopScorersTable
              caption={`De top ${topFivePlaces} van de ${words.caption} in het seizoen ${season}, in ${competitionWords(competition, competitions)}`}
              figure={words.column}
              notes={[
                figure === 'goalInvolvement' && rows.some((row) => row.second === undefined) && unknownAssistsSentence,
              ]}
              rows={rows}
              secondFigure={words.second}
              thirdFigure={words.third}
              // A full bar of the minutes is all of the playing time (#2784).
              whole={words.shares ? figures.maxMinutes : undefined}
            />
          )}
          {rest === null ? null : <Text>{rest}</Text>}
        </>
      )}
      {partly ? (
        <DataLine missing={[note, unknownCardsNote]} />
      ) : (
        <Footing
          figures={figures}
          note={[note, unknownMinutes].filter(Boolean).join(' ') || undefined}
          // The goals of every match count then, so only the assists are missing (#2834).
          what={figure === 'goalInvolvement' && figures.everyGoal !== undefined ? 'de assists' : words.unknown}
        />
      )}
      {total === 0 ? null : <AllPlayersLink competition={competition} figure={figure} season={season} />}
    </Card>
  )
}

/** The rows of the cards whose rows open, with their matches; the others as they are. */
function openingRows(
  rows: readonly TopScorersTableRow[],
  figure: RankedFigure,
  { players }: Pick<RecordFigures, 'players'>,
  { matches, recordHrefs }: { matches: readonly ScorerMatch[]; recordHrefs: ReadonlyMap<string, string> },
): TopScorersTableRow[] {
  const of = (playerId: number) => players.find((player) => player.playerId === playerId)

  if (figure === 'assists') {
    return withRowMatches(
      rows,
      (playerId) => assistMatchesOf(of(playerId)?.assistMatches ?? [], matches, recordHrefs),
      { did: 'een assist gaf', event: 'assist', noun: 'assists' },
    )
  }

  return figure === 'substituteGoals'
    ? withRowMatches(
        rows,
        (playerId) => substituteMatchesOf(of(playerId)?.substituteMatches ?? [], matches, recordHrefs),
        { did: 'als invaller scoorde' },
      )
    : [...rows]
}

/** The columns of the card Doelmannen: the matches he played, his minutes, his clean sheets. */
const goalkeeperColumns = [tableColumns.played, tableColumns.minutes, tableColumns.cleanSheets] as const

/**
 * The card Doelmannen (#1894): a row for each goalkeeper who played, with the matches he
 * played, his minutes and his clean sheets, the most minutes first (`goalkeeperRows`). A clean
 * sheet is a line-up in which he was not taken off or sent off and we conceded nothing. Under
 * the table stand the goalkeepers who did not play (`without`), and then what the figures rest
 * on. The card is soft and in the sidebar, after Kaarten, and has the button for an image.
 */
export function GoalkeepersCard({
  competition,
  competitions,
  figures,
  season,
  seasonOnImage,
  without,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches of the season, which name the league. */
  competitions: readonly string[]
  figures: RecordFigures
  season: string
  seasonOnImage?: string | undefined
  /** The goalkeepers who did not play (see `playersWithoutMatches`). */
  without?: undefined | WithoutMatches
}) {
  const rows = goalkeeperRows(figures.players)

  return (
    <Card
      aria-labelledby={allPlayersCardLinks.cleanSheets.anchor}
      shareable={rows.length > 0 ? { season: seasonOnImage } : undefined}
      surface="soft"
    >
      <Heading anchor id={allPlayersCardLinks.cleanSheets.anchor} level={2}>
        Doelmannen
      </Heading>
      {rows.length === 0 ? (
        <Text>
          {seasonOnImage === undefined
            ? 'Nog geen doelman in de wedstrijdgegevens.'
            : `In ${seasonOnImage} stond geen doelman in de wedstrijdgegevens.`}
        </Text>
      ) : (
        <>
          <DataTable.More about="kolommen van Doelmannen">
            <DataTable
              caption={`De doelmannen van sc Heerenveen in het seizoen ${season}, in ${competitionWords(competition, competitions)}, met hun wedstrijden, minuten en keren de nul gehouden`}
              // On the narrowest screens the matches go behind the button, so the table fits.
              columns={[
                'Doelman',
                { ...tableColumns.played, more: 'narrowest' },
                { ...tableColumns.minutes, key: true },
                tableColumns.cleanSheets,
              ]}
              legend={tableLegend(goalkeeperColumns)}
              rows={rows.map((row) => ({
                cells: [row.matches, row.minutes ?? { missing: 'niet bekend' }, row.cleanSheets],
                display: <PlayerName givenName={row.givenName} href={row.href} surname={row.surname} />,
                header: row.name,
                sortHeader: row.sortName,
              }))}
            />
          </DataTable.More>
        </>
      )}
      <PlayersWithoutMatches without={without} />
      <Footing
        figures={figures}
        note={unknownMinutesNote(figures.players.filter((player) => player.personLine === 'doelman'))}
        what="de doelmannen"
      />
      {rows.length === 0 ? null : <AllPlayersLink competition={competition} figure="cleanSheets" season={season} />}
    </Card>
  )
}
