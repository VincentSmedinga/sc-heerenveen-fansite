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
} from '@fansite/design-system'

import type { ReportFigures } from './report-figures'

import { type AllPlayersCardLink, allPlayersCardLinks } from './all-players-table'
import { type CompetitionChoice, competitionQuery, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import {
  figureRows,
  goalkeeperRows,
  maxMinutesSentence,
  minutesPerGoalMinGoals,
  minutesPerGoalSentence,
  type RankedFigure,
  rankedPlaces,
  reportPlaces,
  substituteGoalsSentence,
  withPlayingTimeShares,
  withSubstituteMatches,
} from './report-figures'
import { type ScorerMatch, substituteMatchesOf } from './scorer-matches'
import { allPlayersAddress } from './season-page'

// The cards of the page Spelers with the figures of the match reports (#832): the lists of the
// assists, the minutes, the substitutes who scored, the whole matches, the times a player went
// off and the times he came on (#1881), the cards (#1893), the goalkeepers (#1894), and the
// table of all the players. They count only the reports that are `klaar`, say of how many
// played matches they miss that report, and name no source: they are our own data. Only a
// season that is over has its name on the image (`seasonOnImage`), and a card of it without
// anything to show names it and doesn't say "nog".

/** The words and columns of a card with a top five. */
type Ranking = {
  anchor: string
  caption: string
  column: TableColumn
  empty: string
  emptyOver: (season: string) => string
  heading: string
  line: (total: number, figures: ReportFigures) => string
  /** A sentence under the table that says how the list counts, when it needs one. */
  note?: (figures: ReportFigures, allGoals: number) => string
  /** The table has no bar and no bold column: a lower figure is better. */
  plain?: true
  /** The second column of figures, beside `column`. */
  second?: TableColumn
  /** The places show their minutes as a share of the most a player could have played. */
  shares?: true
  /** The third column of figures, after `second`: the one the places follow. */
  third?: TableColumn
  topLine: (total: number, figures: ReportFigures) => string
  unknown: string
}

/**
 * The link at the foot of a card to the page with all the players (#2310), sorted on the column
 * of the card, with the season and the chosen competition kept. It is no part of the image of
 * the share button. `figure` is the card, so the link goes where the card goes.
 */
function AllPlayersLink({
  competition,
  figure,
  season,
}: {
  competition: CompetitionChoice
  figure: AllPlayersCardLink
  season: string
}) {
  const { slug, text } = allPlayersCardLinks[figure]
  const query = competitionQuery(competition)

  return (
    <CardLink
      data-hf-card-share-skip=""
      href={`${allPlayersAddress(season, seasonOf(new Date()))}${query === '' ? '?' : `${query}&`}sorteer=${slug}`}
    >
      {text}
    </CardLink>
  )
}

/** What the figures rest on: the line under the content of a card. */
function Footing({ figures, what }: { figures: Pick<ReportFigures, 'known' | 'played'>; what: string }) {
  return <DataLine missing={[missingData(figures.known, figures.played, what)]} />
}

const rankings = {
  assists: {
    anchor: 'assists',
    caption: 'assists van sc Heerenveen',
    column: tableColumns.assists,
    empty: 'Er is nog geen assist in de verslagen.',
    emptyOver: (season: string) => `In de verslagen van ${season} staat geen assist.`,
    heading: 'Assists',
    line: (total: number) => (total === 1 ? '1 speler gaf een assist' : `${total} spelers gaven een assist`),
    topLine: (total: number) => `De top ${reportPlaces} van ${total} spelers die een assist gaven`,
    unknown: 'de assists',
  },
  cards: {
    anchor: 'kaarten',
    caption: 'spelers met de meeste kaarten bij sc Heerenveen',
    column: tableColumns.yellow,
    empty: 'Nog geen kaarten.',
    emptyOver: (season: string) => `In ${season} kreeg niemand een kaart.`,
    heading: 'Kaarten',
    line: (total: number) => (total === 1 ? '1 speler kreeg een kaart' : `${total} spelers kregen een kaart`),
    // The list is on the yellow and the red together, as the table of all the players counts
    // them: the sentence under it says how a yellow-red card counts.
    note: () => 'Een geel-rode kaart telt als een gele en een rode.',
    second: tableColumns.red,
    topLine: (total: number) => `De top ${reportPlaces} van ${total} spelers die een kaart kregen`,
    unknown: 'de kaarten',
  },
  goalInvolvement: {
    anchor: 'betrokken',
    caption: 'spelers die bij de meeste doelpunten betrokken waren bij sc Heerenveen',
    column: tableColumns.goals,
    empty: 'Er is nog geen doelpunt of assist in de verslagen.',
    emptyOver: (season: string) => `In de verslagen van ${season} staat geen doelpunt of assist.`,
    heading: 'Betrokken bij doelpunten',
    line: (total: number) =>
      total === 1 ? '1 speler was bij een doelpunt betrokken' : `${total} spelers waren bij een doelpunt betrokken`,
    note: () =>
      'Een doelpunt telt voor wie scoorde en een assist voor wie hem gaf, ieder één keer. Een strafschop telt als doelpunt, een eigen doelpunt niet. Een strafschop en een eigen doelpunt tellen niet mee bij de vraag of we de assists van een seizoen genoeg kennen.',
    second: tableColumns.assists,
    third: tableColumns.goalInvolvement,
    topLine: (total: number) => `De top ${reportPlaces} van ${total} spelers die bij een doelpunt betrokken waren`,
    unknown: 'de doelpunten en assists',
  },
  minutes: {
    anchor: 'minuten',
    caption: 'spelers met de meeste speeltijd bij sc Heerenveen',
    column: tableColumns.playingTimeShare,
    empty: 'Er zijn nog geen minuten in de verslagen.',
    emptyOver: (season: string) => `In de verslagen van ${season} staan geen minuten.`,
    heading: 'Minuten',
    line: (total: number) => (total === 1 ? '1 speler heeft gespeeld' : `${total} spelers hebben gespeeld`),
    note: maxMinutesSentence,
    shares: true,
    topLine: (total: number) => `De top ${reportPlaces} van ${total} spelers die speelden`,
    unknown: 'de minuten',
  },
  minutesPerGoal: {
    anchor: 'minuten-per-doelpunt',
    caption: 'spelers met de beste verhouding minuten per doelpunt bij sc Heerenveen',
    column: tableColumns.minutesPerGoal,
    empty: `Nog niemand maakte ${minutesPerGoalMinGoals} doelpunten in de verslagen.`,
    emptyOver: (season: string) => `In de verslagen van ${season} maakte niemand ${minutesPerGoalMinGoals} doelpunten.`,
    heading: 'Minuten per doelpunt',
    line: (total: number) =>
      total === 1
        ? `1 speler maakte minstens ${minutesPerGoalMinGoals} doelpunten`
        : `${total} spelers maakten minstens ${minutesPerGoalMinGoals} doelpunten`,
    note: minutesPerGoalSentence,
    plain: true,
    topLine: (total: number) =>
      `De top ${reportPlaces} van ${total} spelers met minstens ${minutesPerGoalMinGoals} doelpunten`,
    unknown: 'de minuten en doelpunten',
  },
  substituted: {
    anchor: 'finishers',
    caption: 'spelers die het vaakst invielen voor sc Heerenveen',
    column: tableColumns.substituted,
    empty: 'Nog niemand viel in.',
    emptyOver: (season: string) => `In ${season} viel niemand in.`,
    heading: 'Finishers',
    line: (total: number) => (total === 1 ? '1 speler viel in' : `${total} spelers vielen in`),
    topLine: (total: number) => `De top ${reportPlaces} van ${total} spelers die invielen`,
    unknown: 'de invallers',
  },
  substitutedOff: {
    anchor: 'starters',
    caption: 'spelers die het vaakst werden gewisseld bij sc Heerenveen',
    column: tableColumns.substitutedOff,
    empty: 'Nog niemand werd gewisseld.',
    emptyOver: (season: string) => `In ${season} werd niemand gewisseld.`,
    heading: 'Starters',
    line: (total: number) => (total === 1 ? '1 speler werd gewisseld' : `${total} spelers werden gewisseld`),
    topLine: (total: number) => `De top ${reportPlaces} van ${total} spelers die werden gewisseld`,
    unknown: 'de wissels',
  },
  substituteGoals: {
    anchor: 'invallers-die-scoorden',
    caption: 'invallers die scoorden voor sc Heerenveen',
    column: tableColumns.substituteGoals,
    empty: 'Nog geen invaller scoorde.',
    emptyOver: (season: string) => `In ${season} scoorde geen invaller.`,
    heading: 'Invallers die scoorden',
    // The goals and not the players, over all of them, also those outside the top five.
    line: (_total: number, figures: ReportFigures) => substituteGoalsSentence(figures),
    topLine: (_total: number, figures: ReportFigures) => substituteGoalsSentence(figures),
    unknown: 'de invallers',
  },
  wholeMatches: {
    anchor: 'negentig-minuten',
    caption: 'spelers met de meeste volle wedstrijden bij sc Heerenveen',
    column: tableColumns.wholeMatches,
    empty: 'Nog niemand speelde een volle wedstrijd.',
    emptyOver: (season: string) => `In ${season} speelde niemand een volle wedstrijd.`,
    heading: 'Negentig minuten',
    line: (total: number) =>
      total === 1 ? '1 speler speelde een volle wedstrijd' : `${total} spelers speelden een volle wedstrijd`,
    topLine: (total: number) => `De top ${reportPlaces} van ${total} spelers die een volle wedstrijd speelden`,
    unknown: 'de volle wedstrijden',
  },
} as const satisfies Record<RankedFigure, Ranking>

/**
 * The card with the table of all the players of the reports: the matches, the line-ups, the
 * times he came on, the minutes, the goals, the assists and the cards. It is a card of the
 * main column, since the table is wide, and white like the squad it follows.
 */
export function AllPlayersCard({
  competition,
  competitions,
  figures,
  season,
  seasonOnImage,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches of the season, which name the league. */
  competitions: readonly string[]
  figures: ReportFigures
  season: string
  seasonOnImage?: string | undefined
}) {
  return (
    <Card aria-labelledby="alle-spelers" shareable={figures.players.length > 0 ? { season: seasonOnImage } : undefined}>
      <Heading anchor id="alle-spelers" level={2}>
        Alle spelers
      </Heading>
      {figures.players.length === 0 ? (
        <Text>
          {seasonOnImage === undefined
            ? 'Er staan nog geen spelers in de verslagen.'
            : `In de verslagen van ${seasonOnImage} staan geen spelers.`}
        </Text>
      ) : (
        <>
          <Text>
            {figures.players.length === 1
              ? '1 speler staat in de verslagen'
              : `${figures.players.length} spelers staan in de verslagen`}
          </Text>
          <DataTable.More about="kolommen van Alle spelers">
            <PlayerFiguresTable
              caption={`Alle spelers in de verslagen van sc Heerenveen in het seizoen ${season}, in ${competitionWords(competition, competitions)}`}
              rows={figureRows(figures.players)}
            />
          </DataTable.More>
        </>
      )}
      <Footing figures={figures} what="de spelers" />
      {figures.players.length === 0 ? null : (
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
 * A card with the top five of a figure (the assists, the minutes, the goals of substitutes, the
 * whole matches, the times off, the times on or the cards): a line under the heading for how
 * many players it is, the table with equal places shared, and under it what the figures rest
 * on. Minuten per doelpunt (#2292) has one column without a bar, the lowest figure first, and a
 * line that says which goals and matches it counts. The cards have two columns, the yellow and
 * the red, and a sentence under the table that says how a yellow-red card counts. Betrokken bij
 * doelpunten (#2289) has three: the goals, the assists and their total, which the places
 * follow. The card is soft, unless `surface` says otherwise, and has the button for an image.
 * The card Invallers die scoorden differs (#2098): its line counts goals, and each player has a
 * row of their own, that opens to the matches in which the player scored after coming on.
 */
export function RankingCard({
  allGoals = 0,
  competition,
  competitions,
  figure,
  figures,
  season,
  seasonOnImage,
  substituteMatches,
  surface = 'soft',
}: {
  /**
   * The goals the list of scorers counts for the choice, in all the played matches: what the
   * line of Minuten per doelpunt sets its goals against.
   */
  allGoals?: number
  competition: CompetitionChoice
  /** The competitions of the matches of the season, which name the league. */
  competitions: readonly string[]
  figure: RankedFigure
  figures: ReportFigures
  season: string
  seasonOnImage?: string | undefined
  /** What the rows of Invallers die scoorden open to; the other cards have no use for it. */
  substituteMatches?: undefined | { matches: readonly ScorerMatch[]; reportHrefs: ReadonlyMap<string, string> }
  /** The surface of the card: soft, unless the cards around it are soft and this one is not. */
  surface?: 'default' | 'soft'
}) {
  const words: Ranking = rankings[figure]
  const ranked = rankedPlaces(figures.players, figure, true)
  const { total } = ranked
  const shown = words.shares ? withPlayingTimeShares(ranked.rows, figures.maxMinutes) : ranked.rows
  const rows =
    figure === 'substituteGoals' && substituteMatches !== undefined
      ? withSubstituteMatches(shown, (playerId) =>
          substituteMatchesOf(
            figures.players.find((player) => player.playerId === playerId)?.substituteMatches ?? [],
            substituteMatches.matches,
            substituteMatches.reportHrefs,
          ),
        )
      : shown
  const everybody = rankedPlaces(figures.players, figure, false).rows.length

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
        <Text>{seasonOnImage === undefined ? words.empty : words.emptyOver(seasonOnImage)}</Text>
      ) : (
        <>
          <Text>{rows.length < everybody ? words.topLine(total, figures) : words.line(total, figures)}</Text>
          <TopScorersTable
            caption={`De top ${reportPlaces} van de ${words.caption} in het seizoen ${season}, in ${competitionWords(competition, competitions)}`}
            figure={words.column}
            plain={words.plain}
            rows={rows}
            secondFigure={words.second}
            thirdFigure={words.third}
          />
          {words.note === undefined ? null : <Text appearance="meta">{words.note(figures, allGoals)}</Text>}
        </>
      )}
      <Footing figures={figures} what={words.unknown} />
      {total === 0 ? null : <AllPlayersLink competition={competition} figure={figure} season={season} />}
    </Card>
  )
}

/** The columns of the card Doelmannen: the matches he played, his minutes, his clean sheets. */
const goalkeeperColumns = [tableColumns.played, tableColumns.minutes, tableColumns.cleanSheets] as const

/**
 * The card Doelmannen (#1894): a row for each goalkeeper of the reports, also one who stayed on
 * the bench, with the matches he played, his minutes and his clean sheets, the most minutes
 * first (`goalkeeperRows`). A clean sheet is a line-up in which he was not taken off or sent
 * off and we conceded nothing. Under it what the figures rest on. The card is soft and in the
 * sidebar, after Kaarten, and has the button for an image.
 */
export function GoalkeepersCard({
  competition,
  competitions,
  figures,
  season,
  seasonOnImage,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches of the season, which name the league. */
  competitions: readonly string[]
  figures: ReportFigures
  season: string
  seasonOnImage?: string | undefined
}) {
  const rows = goalkeeperRows(figures.players)

  return (
    <Card
      aria-labelledby="doelmannen"
      shareable={rows.length > 0 ? { season: seasonOnImage } : undefined}
      surface="soft"
    >
      <Heading anchor id="doelmannen" level={2}>
        Doelmannen
      </Heading>
      {rows.length === 0 ? (
        <Text>
          {seasonOnImage === undefined
            ? 'Nog geen doelman in de verslagen.'
            : `In ${seasonOnImage} stond geen doelman in de verslagen.`}
        </Text>
      ) : (
        <>
          <Text>
            {rows.length === 1 ? '1 doelman staat in de verslagen' : `${rows.length} doelmannen staan in de verslagen`}
          </Text>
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
              legend={tableLegend(goalkeeperColumns, { fullStop: true })}
              rows={rows.map((row) => ({
                cells: [row.matches, row.minutes, row.cleanSheets],
                display: <PlayerName givenName={row.givenName} href={row.href} surname={row.surname} />,
                header: row.name,
                sortHeader: row.sortName,
              }))}
            />
          </DataTable.More>
        </>
      )}
      <Footing figures={figures} what="de doelmannen" />
      {rows.length === 0 ? null : <AllPlayersLink competition={competition} figure="cleanSheets" season={season} />}
    </Card>
  )
}
